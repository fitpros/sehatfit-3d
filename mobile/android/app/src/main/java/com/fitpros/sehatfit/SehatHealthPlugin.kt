package com.fitpros.sehatfit

import android.content.Intent
import android.net.Uri
import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.DistanceRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import java.time.LocalDate
import java.time.Period
import java.time.ZoneId

/**
 * SehatFit's own read-only bridge to Health Connect.
 * Reads steps, distance, active calories and exercise sessions for the last few days.
 * It asks only for READ permissions and never writes to Health Connect.
 */
@CapacitorPlugin(name = "SehatHealth")
class SehatHealthPlugin : Plugin() {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val provider = "com.google.android.apps.healthdata"

    private val perms: Set<String> = setOf(
        HealthPermission.getReadPermission(StepsRecord::class),
        HealthPermission.getReadPermission(DistanceRecord::class),
        HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class),
        HealthPermission.getReadPermission(ExerciseSessionRecord::class)
    )

    private fun sdkReason(): String = when (HealthConnectClient.getSdkStatus(context, provider)) {
        HealthConnectClient.SDK_AVAILABLE -> "ok"
        HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "update_needed"
        else -> if (android.os.Build.VERSION.SDK_INT >= 28) "not_installed" else "unsupported"
    }

    private fun client(): HealthConnectClient = HealthConnectClient.getOrCreate(context)

    @PluginMethod
    fun status(call: PluginCall) {
        val reason = sdkReason()
        if (reason != "ok") {
            call.resolve(JSObject().put("available", false).put("reason", reason).put("granted", false))
            return
        }
        scope.launch {
            try {
                val granted = client().permissionController.getGrantedPermissions().containsAll(perms)
                call.resolve(JSObject().put("available", true).put("reason", "ok").put("granted", granted))
            } catch (e: Exception) {
                call.reject("status_failed")
            }
        }
    }

    @PluginMethod
    fun requestAccess(call: PluginCall) {
        if (sdkReason() != "ok") {
            call.resolve(JSObject().put("granted", false))
            return
        }
        val contract = PermissionController.createRequestPermissionResultContract()
        val intent = contract.createIntent(context, perms)
        startActivityForResult(call, intent, "onAccessResult")
    }

    @ActivityCallback
    private fun onAccessResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        scope.launch {
            try {
                val granted = client().permissionController.getGrantedPermissions().containsAll(perms)
                call.resolve(JSObject().put("granted", granted))
            } catch (e: Exception) {
                call.resolve(JSObject().put("granted", false))
            }
        }
    }

    @PluginMethod
    fun openStore(call: PluginCall) {
        try {
            val uri = Uri.parse("market://details?id=$provider&url=healthconnect%3A%2F%2Fonboarding")
            val i = Intent(Intent.ACTION_VIEW, uri).setPackage("com.android.vending").putExtra("overlay", true).putExtra("callerId", context.packageName)
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(i)
        } catch (e: Exception) {
            try {
                val web = Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=$provider"))
                web.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(web)
            } catch (_: Exception) { }
        }
        call.resolve()
    }

    @PluginMethod
    fun readDays(call: PluginCall) {
        val days = (call.getInt("days", 14) ?: 14).coerceIn(1, 30)
        if (sdkReason() != "ok") { call.reject("unavailable"); return }
        scope.launch {
            try {
                val hc = client()
                if (!hc.permissionController.getGrantedPermissions().containsAll(perms)) { call.reject("not_granted"); return@launch }
                val zone = ZoneId.systemDefault()
                val firstDay = LocalDate.now(zone).minusDays((days - 1).toLong())
                val start = firstDay.atStartOfDay()
                val end = LocalDate.now(zone).plusDays(1).atStartOfDay()

                val outDays = JSArray()
                val groups = hc.aggregateGroupByPeriod(
                    AggregateGroupByPeriodRequest(
                        metrics = setOf(StepsRecord.COUNT_TOTAL, DistanceRecord.DISTANCE_TOTAL, ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL),
                        timeRangeFilter = TimeRangeFilter.between(start, end),
                        timeRangeSlicer = Period.ofDays(1)
                    )
                )
                for (g in groups) {
                    val o = JSObject()
                    o.put("d", g.startTime.toLocalDate().toString())
                    o.put("steps", g.result[StepsRecord.COUNT_TOTAL] ?: 0L)
                    o.put("meters", g.result[DistanceRecord.DISTANCE_TOTAL]?.inMeters ?: 0.0)
                    o.put("kcal", g.result[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.inKilocalories ?: 0.0)
                    outDays.put(o)
                }

                val outSessions = JSArray()
                val res = hc.readRecords(
                    ReadRecordsRequest(
                        recordType = ExerciseSessionRecord::class,
                        timeRangeFilter = TimeRangeFilter.between(start.atZone(zone).toInstant(), end.atZone(zone).toInstant()),
                        pageSize = 200
                    )
                )
                for (r in res.records) {
                    val min = java.time.Duration.between(r.startTime, r.endTime).toMinutes()
                    if (min < 1) continue
                    val range = TimeRangeFilter.between(r.startTime, r.endTime)
                    val agg = hc.aggregate(
                        AggregateRequest(
                            metrics = setOf(DistanceRecord.DISTANCE_TOTAL, ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL),
                            timeRangeFilter = range
                        )
                    )
                    val o = JSObject()
                    o.put("id", r.metadata.id)
                    o.put("d", r.startTime.atZone(zone).toLocalDate().toString())
                    o.put("kind", kindOf(r.exerciseType))
                    o.put("min", min)
                    o.put("meters", agg[DistanceRecord.DISTANCE_TOTAL]?.inMeters ?: 0.0)
                    o.put("kcal", agg[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.inKilocalories ?: 0.0)
                    outSessions.put(o)
                }
                call.resolve(JSObject().put("days", outDays).put("sessions", outSessions))
            } catch (e: SecurityException) {
                call.reject("not_granted")
            } catch (e: Exception) {
                call.reject("read_failed")
            }
        }
    }

    private fun kindOf(t: Int): String = when (t) {
        ExerciseSessionRecord.EXERCISE_TYPE_WALKING -> "walk"
        ExerciseSessionRecord.EXERCISE_TYPE_RUNNING, ExerciseSessionRecord.EXERCISE_TYPE_RUNNING_TREADMILL -> "run"
        ExerciseSessionRecord.EXERCISE_TYPE_BIKING, ExerciseSessionRecord.EXERCISE_TYPE_BIKING_STATIONARY -> "bike"
        ExerciseSessionRecord.EXERCISE_TYPE_ELLIPTICAL -> "ell"
        else -> "gym"
    }

    override fun handleOnDestroy() {
        scope.cancel()
        super.handleOnDestroy()
    }
}
