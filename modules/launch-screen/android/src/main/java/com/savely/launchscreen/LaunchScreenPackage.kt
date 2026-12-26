package com.savely.launchscreen

import android.app.Activity
import android.content.Context
import android.os.Build
import android.os.Bundle
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityLifecycleListener

/**
 * Lets Android take the launch screen away by itself. expo-splash-screen asks for it back to fade it out,
 * and then the first page shows for a moment before the logo covers it again.
 */
class LaunchScreenPackage : Package {
  override fun createReactActivityLifecycleListeners(activityContext: Context) =
    listOf(object : ReactActivityLifecycleListener {
      override fun onCreate(activity: Activity, savedInstanceState: Bundle?) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) activity.splashScreen.clearOnExitAnimationListener()
      }
    })
}
