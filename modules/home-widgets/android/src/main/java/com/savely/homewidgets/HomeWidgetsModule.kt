package com.savely.homewidgets

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class HomeWidgetsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("HomeWidgets")

    AsyncFunction("update") { data: String ->
      updateWidgets(appContext.reactContext ?: throw Exceptions.ReactContextLost(), data)
    }
  }
}
