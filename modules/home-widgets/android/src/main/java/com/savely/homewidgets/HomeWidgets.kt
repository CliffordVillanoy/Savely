package com.savely.homewidgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.view.View
import android.widget.RemoteViews
import androidx.core.content.edit
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private const val STORE = "savely.widgets"
private const val DATA = "data"

/** A widget draws the last data from the app. src/domain/widgets.ts makes it, and leaves private amounts out. */
abstract class HomeWidget(private val layout: Int, private val opens: String) : AppWidgetProvider() {
  protected abstract fun RemoteViews.fill(context: Context, data: JSONObject)

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val views = RemoteViews(context.packageName, layout)
    views.fill(context, readData(context))
    val open = Intent(Intent.ACTION_VIEW, Uri.parse(opens)).setPackage(context.packageName)
    val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    views.setOnClickPendingIntent(android.R.id.background, PendingIntent.getActivity(context, 0, open, flags))
    manager.updateAppWidget(ids, views)
  }
}

class MonthWidget : HomeWidget(R.layout.savely_widget_month, "savely:///") {
  override fun RemoteViews.fill(context: Context, data: JSONObject) {
    setTextViewText(R.id.title, data.getString("month"))
    setInt(R.id.money, "setSecondaryProgress", data.share("spent"))
    setInt(R.id.money, "setProgress", data.share("saved"))
    setTextViewText(R.id.savings, data.getString("savings"))
    setTextViewText(R.id.expenses, data.getString("expenses"))
    fillExtra(context, data)
  }
}

class ExtraWidget : HomeWidget(R.layout.savely_widget_extra, "savely:///") {
  override fun RemoteViews.fill(context: Context, data: JSONObject) {
    setTextViewText(R.id.title, data.getString("month"))
    fillExtra(context, data)
  }
}

class WeeksWidget : HomeWidget(R.layout.savely_widget_weeks, "savely:///overview") {
  override fun RemoteViews.fill(context: Context, data: JSONObject) {
    val state = data.getString("state")
    show(R.id.empty, state == "empty")
    show(R.id.graph, state != "empty")
    show(R.id.hidden, state == "secret")
    show(R.id.middle_line, state != "secret") // makes room for the text

    val lines = data.getJSONArray("lines")
    setTextViewText(R.id.top_amount, lines.optString(0))
    setTextViewText(R.id.middle_amount, lines.optString(1))
    show(R.id.top_amount, lines.length() > 0)
    show(R.id.middle_amount, lines.length() > 0)

    removeAllViews(R.id.weeks)
    val weeks = data.getJSONArray("weeks")
    for (i in 0 until weeks.length()) {
      val week = weeks.getJSONObject(i)
      val views = RemoteViews(context.packageName, R.layout.savely_widget_week)
      views.setInt(R.id.savings, "setProgress", week.share("savings"))
      views.setInt(R.id.expenses, "setProgress", week.share("expenses"))
      views.setTextViewText(R.id.days, week.getString("days"))
      addView(R.id.weeks, views)
    }
  }
}

private fun RemoteViews.fillExtra(context: Context, data: JSONObject) {
  setTextViewText(R.id.extra_name, data.getString("extraName"))
  setTextViewText(R.id.extra, data.getString("extra"))
  val color = if (data.getBoolean("over")) R.color.savely_widget_red else R.color.savely_widget_ink
  // Only newer phones can change this color later, when the phone goes from light to dark.
  if (Build.VERSION.SDK_INT >= 31) setColor(R.id.extra, "setTextColor", color)
  else setTextColor(R.id.extra, context.getColor(color))
}

private fun RemoteViews.show(view: Int, shown: Boolean) = setViewVisibility(view, if (shown) View.VISIBLE else View.GONE)

/** From 0 to 1 in the data, from 0 to 1000 in the bars. */
private fun JSONObject.share(name: String) = Math.round(getDouble(name) * 1000).toInt()

/** Before Savely has been opened, there is nothing stored yet. */
private fun readData(context: Context): JSONObject {
  val stored = context.getSharedPreferences(STORE, Context.MODE_PRIVATE).getString(DATA, null)
  if (stored != null) return JSONObject(stored)
  val month = SimpleDateFormat("MMMM", Locale.US).format(Date())
  return JSONObject(
    """{"state":"empty","month":"$month","savings":"₱0","expenses":"₱0","extraName":"Extra","extra":"₱0",
      "over":false,"saved":0,"spent":0,"weeks":[],"lines":[]}""",
  )
}

/** Stores the data and draws every widget on the home screen again. */
internal fun updateWidgets(context: Context, data: String) {
  context.getSharedPreferences(STORE, Context.MODE_PRIVATE).edit { putString(DATA, data) }
  val manager = AppWidgetManager.getInstance(context)
  for (widget in listOf(MonthWidget(), WeeksWidget(), ExtraWidget())) {
    val ids = manager.getAppWidgetIds(ComponentName(context, widget.javaClass))
    if (ids.isNotEmpty()) widget.onUpdate(context, manager, ids)
  }
}
