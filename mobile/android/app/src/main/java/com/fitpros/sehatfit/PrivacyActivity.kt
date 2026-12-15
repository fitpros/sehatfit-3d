package com.fitpros.sehatfit

import android.app.Activity
import android.os.Bundle
import android.widget.ScrollView
import android.widget.TextView

/**
 * Shown by Health Connect when the user asks why SehatFit wants access
 * (Android 13 rationale intent and Android 14+ permission-usage screen).
 */
class PrivacyActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val pad = (16 * resources.displayMetrics.density).toInt()
        val text = TextView(this).apply {
            setText(R.string.health_privacy)
            setPadding(pad, pad, pad, pad)
            textSize = 16f
            setTextIsSelectable(true)
        }
        setContentView(ScrollView(this).apply { addView(text) })
        title = getString(R.string.health_privacy_title)
    }
}
