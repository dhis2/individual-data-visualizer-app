# Using the Individual Data Visualizer app

The Individual Data Visualizer app lets you analyze events, enrollments and tracked entities. You can
show individual records in a line list, or aggregated counts and values in a pivot table. Line lists
and pivot tables use the same sidebar, layout panel and download menu.

The app is planned to replace the **Line Listing** app and the **Event Reports** app. Charts are planned
for a later version, and the app will then also replace the **Event Visualizer** app. For now, DHIS2
still includes the Line Listing and Event Reports apps, so you can use them side by side with this app.

The app needs DHIS2 2.43.3 or later. On an older version, the app shows **This app needs a newer
version of DHIS2**.

> **Note**
>
> You can open line lists that you saved in the Line Listing app, and event reports that you saved in
> the Event Reports app. You cannot save changes to these older visualizations in place, and **Save**
> stays disabled. Use **Save as…** in the **File** menu to save a copy. If you choose **Rename…** for one of them, the app offers to save it as
> a new visualization instead.

![The parts of the app: 1 toolbar, 2 dimensions sidebar, 3 layout panel, 4 visualization area](resources/images/individual_data_visualizer/overview-parts.png)

The app has four parts:

1. **Toolbar**: buttons to start, open and save a visualization, and the **File**, **View** and
   **Download** menus. See [Save and share visualizations](#save-and-share-visualizations),
   [View menu](#view-menu) and [Download data](#download-data).
2. **Dimensions sidebar**: choose a data source, then find its dimensions. The sidebar groups the
   dimensions in cards, for example one card for the enrollment and one for the events. See
   [Choose a data source](#choose-a-data-source).
3. **Layout panel** (**layout** in the app): choose the view type, and put dimensions in the areas of
   the layout, such as **Columns** and **Filter**. The buttons at the bottom of the panel create the
   line list or pivot table. See [Add dimensions to the layout](#add-dimensions-to-the-layout).
4. **Visualization area**: shows the line list or pivot table. Before you create one, it lists the
   visualizations that you viewed most.

## View types

- **Line list**: one row for each event, enrollment or tracked entity. Use it to look at individual
  records.
- **Pivot table**: aggregated counts or values of events or enrollments, arranged in rows and columns.

Choose the view type from the menu at the top left of the layout panel. **Line list** is under
**Individual data view**. **Pivot table** is under **Aggregated view**. The menu also shows **Column**,
**Bar**, **Line** and **Area**, marked **Coming soon**. You cannot choose these yet. The app remembers
the view type that you used last in your browser.

![The view type menu](resources/images/individual_data_visualizer/vis-type-menu.png)

When you change the view type, the app keeps the dimensions in the layout where it can:

- From a line list to a pivot table, organisation units go to **Columns**, periods go to **Rows** and
  all other dimensions go to **Filter**. A pivot table cannot use program indicators. If the layout
  has program indicators, the app lists them and asks you to confirm before it removes them. The
  confirmation also lists **Created by** and **Last updated by**, because a pivot table cannot use
  them. If an organisation unit or period dimension in **Columns** or **Rows** has no items, the dialog
  tells you. The app uses the default selection (**User organisation unit** for organisation
  units, the default relative period for periods). The button then reads **Use defaults and convert**.
- From a pivot table to a line list, the dimensions in **Rows** move to **Columns**. The app removes
  the data item in the **Value** area, so if you go back to a pivot table, the cells show counts
  again.
- A custom title goes back to **Auto generated**. If you hid the title with **None**, it stays hidden.

> **Note**
>
> Pivot tables are available for event and enrollment data only. To show tracked
> entity data, use a line list.

## Choose a data source

Open the **Choose a data source** menu at the top of the sidebar. The menu has two sections:

- **Programs**: all programs that you can read data from.
- **Analyze without a program**: all tracked entity types that you can read data from. Choose one of
  these to list tracked entities without a program.

If the menu has many data sources, enter text in **Filter data sources** to find one. Choose
**Show more** to see all items in a section.

![The data source menu](resources/images/individual_data_visualizer/data-source-select.png)

After you choose a data source, the sidebar shows its dimensions in cards:

- **Event program** (without registration): a card with the program's data elements, and a **Program
  indicators** card.
- **Tracker program**: a registration card with the attributes of the tracked entity type and the
  program (for example, **Person registration**), an **Enrollment data** card, an **Event data** card
  with one section for each program stage, and a **Program indicators** card.
- **Tracked entity type**: a registration card with the attributes of the tracked entity type.

The **Program indicators** card shows only when the program has program indicators you can see.

Program indicators are available in line lists only. In a pivot table, the **Program indicators**
card is collapsed, and you cannot add its program indicators to the layout. When you open the card,
it shows a message that program indicators can only be used in line lists. If you try to drag one
to the layout, the app shows **Cannot be used in a Pivot table.**

Two more cards can show for every data source. **Other** shows only when the server has organisation
unit group sets:

- **Metadata**: **Last updated on**, **Last updated by**, **Created on**, **Created by** and **Completed
  on**. These describe the record of each row, not the program: the event in an event list, the
  enrollment in an enrollment list and the tracked entity in a tracked entity list. For example,
  **Created on** in an enrollment list is when the enrollment was created.
    - For events and enrollments, **Created on** and **Last updated on** use the time on the device
      where the record was created or last changed, for example a phone that captured it offline. If
      the device did not send a time, they use the time when the server saved the record. For tracked
      entities, they always use the server time.
    - **Created by** and **Last updated by** are the user who saved the record to the server. In a
      pivot table, you cannot add them to the layout.
    - **Completed on** is when the event or enrollment was marked as complete. A tracked entity list
      cannot use **Completed on**.
    - To see when the data was collected, use the event date or the enrollment date.
- **Other**: organisation unit group sets. A group set sorts organisation units into groups, for
  example by facility type or by ownership. Add a group set to the layout to show which group the
  organisation unit of each record belongs to.

If a program has custom labels, the app uses them in the card titles, the dimension names, the column
headers, the buttons that create the visualization and the auto-generated visualization title. For
example, a program can call its events "Visits" or its organisation unit "Health facility". So when
you choose another program, these names can change too. You set custom labels for a program in the
Metadata Management app.

You can choose another data source at any time. The app does not remove anything from the layout, so
you can add dimensions from more than one data source:

- A tracked entity list can combine programs that have the same tracked entity type.
- An event list, an enrollment list and a pivot table use one program. With dimensions from two
  programs in the layout, their buttons are disabled with **Not valid with multiple programs**.
- You cannot combine dimensions of two tracked entity types. The sidebar shows a message, and you
  cannot add the dimensions of the second tracked entity type.

Choosing another data source changes only the sidebar. The visualization shows the data of the
dimensions in the layout, so when you click **Update** without changing the layout, you see the same
data as before. To see which program a dimension in the layout belongs to, hover over it.

To start again with an empty layout, choose **New** in the toolbar.

To find a dimension, enter text in **Search**, or use **Filter** to show one type of dimension only:
**Org units**, **Org unit group sets**, **Periods**, **Statuses**, **Data elements**, **Program
attributes**, **Program indicators**, **Categories**, **Category option group sets** or **Users**.
To clear the filter, click the cross next to it. A search or a filter opens the collapsed cards that
have results, also a card that is collapsed because you cannot use its dimensions, such as the
**Program indicators** card in a pivot table. To open or close all cards at the same time, click
**Expand all cards** or **Collapse all cards** next to **Search**.

![The sidebar for a tracker program](resources/images/individual_data_visualizer/program-dimensions.png)

## Add dimensions to the layout

The layout has areas. A line list layout has the **Columns** and **Filter** areas. A pivot table layout
has the **Columns**, **Rows**, **Filter** and **Value** areas.

- **Columns**: in a line list, each dimension is a column of the table. In a pivot table, the values
  of each dimension are the column headings.
- **Rows**: in a pivot table, the values of each dimension are the row headings.
- **Filter**: the dimension limits the data, without showing as a column or a row. The values that you
  filter by show under the title.
- **Value**: in a pivot table, what each cell shows. See [Show a value instead of a
  count](#show-a-value-instead-of-a-count).

A filter on a dimension in the **Columns** or **Rows** area also limits the data. For example, a line
list with **Age in years** greater than 5 in **Columns** shows only the records where the age is
greater than 5.

You can add a dimension to the layout in three ways:

- Hold the pointer over the dimension in the sidebar and click the plus icon. The dimension goes to
  the **Columns** area.
- Drag the dimension from the sidebar to an area of the layout.
- Click the dimension to open its dialog. Click **Add to Columns**, or click the arrow next to it and
  choose another area.

A dimension that you cannot add to the layout is greyed out in the sidebar and has no plus icon.

To add several dimensions at the same time, hold **Shift** and click each dimension in the sidebar.
Then drag one of them to an area of the layout. All the selected dimensions go to that area. If the
layout cannot use some of them, the app adds the others and shows which ones it did not add.

Each dimension in the layout has a menu (**⋯**, three dots icon). Use it to move the dimension to another area or to
remove it. To remove a dimension, you can also drag it out of the layout panel. You remove dimensions
one at a time.

### Filter a data item

In a data item's dialog, choose **Show all values** or **Filter**. The filter depends on the type of
the data item:

- **Numeric**: comparisons such as **equal to (=)**, **greater than (>)** and **less than (&lt;)**, and
  **is empty / null** or **is not empty / not null**. Choose **Add filter** to add more conditions.
  A record must match all the conditions. For example, **greater than (>)** 5 and **less than (&lt;)** 10
  keep the values between 5 and 10.
- **Option set**: choose the options to include. The list also has **No value**, for records where the
  data item is empty.

![A filter on a numeric data element](resources/images/individual_data_visualizer/conditions-modal.png)

![A filter on an option set data element](resources/images/individual_data_visualizer/option-set-condition.png)

In a line list, if the program stage is repeatable, the dialog for a data element has two tabs:
**Data** and **Repeated events**. Pivot tables do not have the **Repeated events** tab. On this tab, you
set how many of the most recent and the oldest events of that stage to include.

![The Repeated events tab with the three most recent events](resources/images/individual_data_visualizer/repeated-events-modal.png)

In an enrollment list, each repetition is its own column, for example **(most recent -1)**.

![An enrollment list with a column for each of the three most recent events](resources/images/individual_data_visualizer/repeated-events-result.png)

### Group values by legend

A numeric data item that has legend sets assigned can be grouped by legend. Its dialog then has a
**Grouping** section, with one card for each legend set and a **No grouping** card. With a legend set
chosen, the table shows the name of the legend item that each value falls in, for example **20 - 40**,
instead of the value itself.

- In a pivot table, the first legend set is chosen when you add the data item.
- In a line list, **No grouping** is chosen when you add the data item.

![Grouping options for a numeric data element](resources/images/individual_data_visualizer/grouping-modal.png)

When a grouping is chosen, the **Filtering** section filters by group: choose **Show all groups** or
**Filter**. With **Filter**, move the groups that you want to keep to **Selected groups**. If you change
the grouping, the app removes the filter.

![A filter on the groups of a legend set](resources/images/individual_data_visualizer/grouping-filter.png)

### Organisation units, periods and status

Organisation unit, date and status dimensions show in the registration, enrollment and event cards,
together with the other dimensions of the program.

**Organisation unit**: choose organisation units in the tree, or choose levels or groups. You can also
choose **User organisation unit**, **User sub-units** or **User sub-x2-units**. These use the data
capture organisation units of the person who views the visualization, so different users see data
for their own organisation units.

When you open an organisation unit dimension that is not in the layout, the **User organisation unit**
checkbox is already selected.

If you choose a level, the visualization uses all organisation units at that level within the
organisation units that you chose. For example, **Sierra Leone** and the **District** level give every
district in Sierra Leone, but no row or column for Sierra Leone itself. A group works the same way:
the visualization uses the organisation units of the group within the organisation units that you
chose.

In a tracker program, the registration card also has **Registration org. unit**: the organisation unit
where the tracked entity was registered. You can use it in event, enrollment and tracked entity lists,
and in pivot tables to count events or enrollments.

![The organisation unit dialog](resources/images/individual_data_visualizer/orgunit-dimension.png)

**Dates** (for example, the report date or the enrollment date): choose **Choose from presets** to
choose relative or fixed periods, or **Define start - end dates** to enter a date range. When you open
a date dimension that is not in the layout, the default relative period for analysis is already
selected. This is a system setting, and it is **Last 12 months** unless your administrator changed it.
**Created on** and **Completed on** also start with the default relative period.

A pivot table cannot use **Define start - end dates** in **Columns** or **Rows**. The app shows **Date
range not supported**. Move the period to **Filter**, or use a fixed or relative period.

A _relative period_, for example **Last 3 months**, moves with the date on which you open the
visualization. A saved visualization with a relative period always shows recent data. A _fixed
period_, for example **January 2026**, always shows the same data.

![The period dialog for a date dimension](resources/images/individual_data_visualizer/period-dimension.png)

**Status**:

- **Event status**:
    - **Active**: the event has data and is not completed yet.
    - **Completed**: the event is marked as complete.
    - **Scheduled**: the event has a scheduled date, but it has not happened yet, so it has no data.
- **Enrollment status**:
    - **Active**: the enrollment is open.
    - **Completed**: the enrollment is marked as complete, for example when the person finished the
      program.
    - **Cancelled**: the enrollment ended before it was complete.

![The event status dialog](resources/images/individual_data_visualizer/status-dimension.png)

## Create the line list or pivot table

The buttons at the bottom of the layout panel create the visualization. The button that you click
sets what each row is, or what the pivot table counts.

For a line list, in the order of the buttons:

- **Tracked entity list**: one row for each tracked entity, for example one row for each person.
- **Enrollment list**: one row for each enrollment.
- **Event list**: one row for each event.

For a pivot table:

- **Enrollment table**: the cells count enrollments, or aggregate a value of the enrollments.
- **Event table**: the cells count events, or aggregate a value of the events.

There is no tracked entity table. To show tracked entity data, use a line list.

For more about values, see [Show a value instead of a count](#show-a-value-instead-of-a-count).

In an enrollment list, a data element of a program stage shows the value from the most recent event
of that stage. If that event has no value for the data element, the cell is empty. Scheduled events
are not used. To show more events of a repeatable stage, see the **Repeated events** tab in
[Filter a data item](#filter-a-data-item).

The button labels use the program's own names. For example, in a program where the tracked entity type
is "Person", the first button is **Create Person list**.

![The layout panel, with the buttons for a line list marked](resources/images/individual_data_visualizer/action-buttons.png)

After you create a visualization, its button changes to **Update**, for example **Update Event list**.
The other buttons change to **Switch to**, for example **Switch to Enrollment list**. If a button is
disabled, hold the pointer over it to see why.

The buttons are disabled until the layout has:

- **In a line list**:
    - at least one dimension in **Columns**
    - a period dimension with at least one period, for example the event date or the enrollment date.
      A date data element is not a period dimension
    - an organisation unit dimension with at least one organisation unit
- **In a pivot table**:
    - at least one dimension in **Columns** or **Rows**
    - a period dimension and an organisation unit dimension, each with at least one item. A period or
      organisation unit dimension in **Columns** or **Rows** must always have items. An empty one in
      **Filter** is allowed if another dimension of the same type has items

For example, with data elements from two program stages in the layout, an event list is not
possible, so **Switch to Event list** is disabled:

![The buttons after you create an enrollment list, with Switch to Event list disabled](resources/images/individual_data_visualizer/action-buttons-update.png)

Next to the buttons of a line list, a label shows what each row is, for example **One row for each
Event**.

If you change the layout after you create the visualization, the visualization fades and the
visualization area shows **Changes not applied** until you click **Update**. If the layout cannot
create a visualization, for example because a period has no items, the visualization does not fade
and the buttons are disabled instead.

![A line list with changes that are not applied yet](resources/images/individual_data_visualizer/changes-not-applied.png)

Above the table, the app shows the title, the subtitle if you added one, and a line that lists the
values of the dimensions in the **Filter** area. Unless you enter your own title, the app makes one from what
the visualization shows, for example **Events** for an event list or **Enrollments** for an
enrollment list. To change the title, see [Style](#style).

![A line list with its title and filter line](resources/images/individual_data_visualizer/line-list-result.png)

Below a line list, a bar shows the page number. Use the previous and next buttons, or enter a page
number, to move between pages. Click **Pagination options** to choose **Rows per page**: 5, 10, 15,
20, 25, 50 or 100. This choice applies to your view only and is not saved.

If the analytics database of the server is Doris or ClickHouse, the bar also shows the number of
rows, for example **12 events**, and the number of pages. With a PostgreSQL analytics database, it
shows the number of rows only when all rows fit on one page.

### Pivot tables

![An empty pivot table layout](resources/images/individual_data_visualizer/pivot-layout.png)

By default, each cell of a pivot table shows a count of events or enrollments. The **Value** area shows
**Count**.

![A pivot table that shows counts](resources/images/individual_data_visualizer/pivot-result.png)

### Show a value instead of a count

To show the value of a numeric data item in each cell instead of a count, put the data item in
the **Value** area of the layout. You can do this in three ways:

- Drag the data item to the **Value** area.
- In the data item's dialog, click the arrow next to **Add to Columns** and choose **Use as value**.
- In the menu of a dimension in the layout, choose **Use as value**.

![The menu of a dimension in the layout, with Use as value](resources/images/individual_data_visualizer/use-as-value-menu.png)

Only numeric data items can be a value. In the **Value** area, click the aggregation type to change
how the cells aggregate the value. The first item in the menu, for example **Use item default (Sum)**,
uses the data item's own aggregation type, shown in brackets. If the data item has no aggregation type
of its own (**None**), the cells use **Average**. The menu offers **Sum**, **Average**, **Count**,
**Min**, **Max**, **Standard deviation**, **Variance** and four first and last value types. The first
and last value types work in an event table only: with one of them, the Enrollment table button is
disabled. To go back to counts, click **Reset to count** (arrow icon).

![A pivot table that shows the average weight](resources/images/individual_data_visualizer/pivot-cell-value.png)

## Change the display

To change the display, click **List options** for a line list or **Table options** for a pivot table.
The **Options** dialog opens. The options are different for line lists and pivot tables. Click
**Update** to apply your changes. **Hide** closes the dialog and keeps your changes without applying
them.

The dialog has the tabs **Data**, **Style** and, for a line list, **Legend**. The following
sections describe each tab, with a screenshot of it.

### Data

For a line list, the **Data** tab has one option:

- **Skip rounding**: show numeric values with all their decimals. By default, the app rounds them,
  for example **3 289.95** instead of **3 289.9544**.

For a pivot table, the **Data** tab has these options:

- **Display**
    - **Cumulative values**: add up the cell values along each row, so that each cell shows the total
      of itself and the cells before it.
    - **Dimension labels**: show the names of the dimensions in the layout, for example **Gender** and
      **Event org. unit**, in the table headers. It is on by default.
    - **Skip rounding**: show numeric values with all their decimals, as for a line list.
- **Totals**: **Column totals**, **Column sub-totals**, **Row totals** and **Row sub-totals** add
  totals at the end of the table, and sub-totals for each group when **Columns** or **Rows** has more
  than one dimension. Totals are not available with **Cumulative values**.
- **Empty data**
    - **Hide empty rows**: do not show rows that have no data.
    - **Hide N/A data**: do not show the **N/A** row or column. It counts the records that have no
      value for a dimension.
- **Limit**: show only some of the rows. Choose the **Sort order** (**Low to high** or **High to
  low**) and the number of rows in **Top limit**. **Top limit** must be a whole number of 1 or more.

![The Data tab for a pivot table](resources/images/individual_data_visualizer/pivot-data-options.png)

### Style

Line lists and pivot tables share most style options. A pivot table also has **Fix column headers to
top of table** and **Fix row headers to left of table**. Both are off by default. They keep the
headers in view when you scroll a large table. In a pivot table, **Display organisation unit
hierarchy** is in a **Labels** section.

![The Style tab for a line list](resources/images/individual_data_visualizer/style-options.png)

- **Title**: **Auto generated**, **None** or **Custom**. With **Custom**, enter your own title. The
  auto-generated title describes what the visualization shows:
    - For events or enrollments, it uses the plural name that the program gives them, if it has one.
      For example, a program that calls its events "Visits" gets the title **Visits**. If the program
      has a singular name only, for example "Visit", the title is **Visit list** in a line list and
      **Visit count** in a pivot table. Otherwise the title is **Events** or **Enrollments**.
    - For tracked entities, it uses the plural name of the tracked entity type if it has one.
      Otherwise it is the name of the tracked entity type followed by **list**, for example **Person
      list**.
    - When a pivot table shows a value, the title is the data item and its aggregation type, for
      example **MCH Weight (g) · Average**.
- **Subtitle**: the app does not make a subtitle. Enter one if you want it.
- **Display density**: the space around the text in each cell: **Comfortable**, **Normal** or
  **Compact**.
- **Font size**: **Large**, **Normal** or **Small**.
- **Digit group separator**: the character between groups of three digits in large numbers: **None**,
  **Space** or **Comma**. A new visualization starts with the value of the **Default digit group
  separator to display in analysis modules** setting, in the **Analytics** section of the System
  Settings app. The option that you choose here overrides that setting for this visualization.
- **Display organisation unit hierarchy**: show the full path of each organisation unit, for example
  **Sierra Leone / Bo / Baoma / Jembe CHC** instead of **Jembe CHC**. In a line list, the path shows
  for one organisation unit column only: the one that matches the list. This is the event
  organisation unit in an event list, the enrollment organisation unit in an enrollment list, and the
  registration organisation unit in a tracked entity list. Other organisation unit columns show the
  name only.

![A line list that shows the organisation unit hierarchy](resources/images/individual_data_visualizer/orgunit-hierarchy-result.png)

### Legend

For a line list, the **Legend** tab colors cells with a legend. You can:

- choose if the legend changes the background color or the text color
- use the legend set assigned to each data item in the Metadata Management app, or choose one legend
  for the whole visualization
- show a legend key

![The Legend tab for a line list](resources/images/individual_data_visualizer/legend-options.png)

![A line list colored with one legend for the whole list, with the legend key](resources/images/individual_data_visualizer/legend-result.png)

> **Note**
>
> Pivot tables do not have a **Legend** tab.

## View menu

The **View** menu in the toolbar has these items:

- **Hide layout** and **Hide dimensions sidebar**. Hide both to show the visualization in the full
  width of the window.
- **Resize layout to fit**: set the height of the layout panel to fit the dimensions in it. Use it
  after you change the height of the panel by dragging its bottom edge. To do the same, you can also
  double-click the bottom edge.
- **Reset dimensions sidebar width**: set the sidebar back to its default width. To change the width
  of the sidebar, drag its edge. Double-click the edge to reset the width.
- **Show interpretations and details**: open a panel at the right of the visualization. This item is
  available for saved visualizations only. The panel has two parts:
    - **About this line list**: the description, who created the visualization and when, when it was
      last updated, how many times it was viewed, and who it is shared with. Click **Subscribe** to get
      a notification about new interpretations.
    - **Interpretations**: read and write interpretations. The panel is the same as in the other DHIS2
      analytics apps. You can mention other users with `@username`.

![A saved line list with the interpretations and details panel open](resources/images/individual_data_visualizer/interpretations-panel.png)

Two buttons at the top right of the toolbar also change the view:

- **Expand visualization and hide panels** (full screen icon) hides the sidebar, the layout panel and
  the details panel. Click it again (**Show panels**) to show the panels that were open before.
- **Show details panel** opens the interpretations and details panel. **Hide details panel** closes it.

![The View menu, with the two view buttons marked at the top right](resources/images/individual_data_visualizer/view-menu.png)

## Download data

Open the **Download** menu. The download contains all the data of the visualization, not only the
rows on the current page.

- **HTML+CSS (.html+css)** opens the table as a styled web page in a new browser tab. You can print it
  or save it from the browser.
- **Plain data source** downloads the data as **JSON**, **XML**, **Microsoft Excel** (.xlsx) or
  **CSV**. Use Microsoft Excel or CSV to work with the data in a spreadsheet, and JSON or XML to use it
  in another system. For each format, choose the **Metadata ID scheme**. It sets whether the file
  identifies data items, organisation units and options by ID, code or name:
    - **ID**: the unique identifier (UID) of each item.
    - **Code**: the code of each item.
    - **Name**: the name of each item, which is the easiest to read.

![The Download menu, with the Metadata ID scheme for Microsoft Excel](resources/images/individual_data_visualizer/download-excel.png)

## Save and share visualizations

Use the **File** menu to manage saved visualizations. The items that are available depend on your
access to the current visualization.

- **New**: start a new visualization.
- **Open…**: open a saved visualization. You can filter the list by view type.
- **Save…** or **Save**: save a new visualization, or save your changes to a saved one. You need edit
  access to save changes.
- **Save as…**: save a copy with a new name.
- **Rename…**: change the name and description. You need edit access.
- **Translate…**: translate the name and description into other languages. You need edit access.
- **Share…**: choose which users and user groups can see or edit the visualization.
- **Get link…**: copy a link that opens the visualization in this app.
- **Delete**: delete the visualization. You cannot delete a visualization that is on a dashboard.

**Save** is disabled when:

- you have not changed anything since you opened or saved the visualization.
- you do not have edit access to the visualization.
- the visualization is from the Line Listing app or the Event Reports app. **Save** stays disabled
  even after you change the visualization. Use **Save as…** instead.

**Save as…** is in the **File** menu only. You can use it for any saved visualization, even when you
have not changed it.

If the visualization has changes that you did not save, **New** and **Open…** ask you to confirm. In
the **Discard unsaved changes?** dialog, choose **Yes, leave** to continue or **No, cancel** to stay.
The browser also asks before you close or reload the tab.

![The File menu for a saved visualization](resources/images/individual_data_visualizer/file-menu.png)

To see or write interpretations, see [View menu](#view-menu).

## Show a visualization on a dashboard

You can add saved line lists and pivot tables to a dashboard in the Dashboard app. When you edit a
dashboard, enter the name of the visualization in **Search for items to add to this dashboard**. Line
lists and pivot tables are under **Event visualizations**.

![The item search of the Dashboard app, with a line list under Event visualizations](resources/images/individual_data_visualizer/dashboard-search.png)

![A line list and a pivot table on a dashboard](resources/images/individual_data_visualizer/dashboard-plugin.png)

On a dashboard:

- To sort a line list, click the sort icon in a column header. The sorting applies to your view only.
  It is not saved in the visualization.
- Dashboard filters are not applied to these items. If you set a dashboard filter, the item shows
  **Filters are not applied to Event visualizations**. Click **Show without filters** to see the item.

## Troubleshooting

### The Create or Update button is disabled

Hold the pointer over the button for a moment. A message shows why you cannot use it. For example:

- **Nothing selected. Add items to the layout to get started.**: add at least one dimension to the
  layout.
- **Not valid with multiple programs**: the layout has dimensions from two programs. Remove the
  dimensions of one program, or use a tracked entity list.
- **Not valid with multiple program stages**: an event list can use data elements from one program
  stage only. Use an enrollment list, or remove the data elements of the other stages.
- **Not valid with event programs**: an event program has no enrollments or tracked entities. Use an
  event list.
- **Add at least one dimension to columns** or **Add at least one dimension to columns or rows**: add
  a dimension to **Columns**. In a pivot table, **Rows** also works.
- **Select at least one period** and **Select at least one organisation unit**: add the dimension, and
  choose at least one item.
- **Select at least one item for every period and org unit dimension**: in a pivot table, a period
  or organisation unit dimension in **Columns** or **Rows** has no items. Choose items, or move the
  dimension to **Filter**.
- **Not valid with tracked entity attributes and event programs**: an event list cannot combine an
  event program with dimensions of a tracked entity type.
- **Not valid with categories** and **Not valid with category option group sets**: an enrollment or
  tracked entity list cannot use them. Remove them, or use an event list.
- **Not valid with Completed on**: a tracked entity list cannot use **Completed on**.
- **Not valid with program indicators**: a tracked entity list cannot use program indicators.
- **Not valid with first or last value aggregation**: an enrollment table cannot aggregate a first or
  last value. Use an event table.
- **Not valid with multiple tracked entity types**: use dimensions of one tracked entity type.

This also applies to a saved visualization that you open. If it has no period or no organisation unit
with items, **Update** is disabled until you add one.

See [Create the line list or pivot table](#create-the-line-list-or-pivot-table).

### I cannot find a visualization from the Data Visualizer app

**Open…** lists line lists and pivot tables of individual data only. These are the visualizations
that you saved in this app, in the Line Listing app or in the Event Reports app. Visualizations from
the Data Visualizer app use aggregate data and are not listed. Open them in the Data Visualizer app.

### I cannot add a program indicator to a pivot table

Pivot tables do not support program indicators. Use a line list to show them. If you change a line
list that has program indicators to a pivot table, the app lists them and asks you to confirm before
it removes them. See [View types](#view-types).

### I cannot save my changes to an older line list or event report

The **Save** button is disabled for a visualization from the Line Listing app or the Event Reports
app, even after you change it. The app does not mark these visualizations. To keep your changes, open
the **File** menu and choose **Save as…**. This saves a copy. After that, you can save changes to the
copy with **Save**.

The **Update** button below the layout still works for these visualizations. It shows your changes on
the screen, but it does not save them.

See [Save and share visualizations](#save-and-share-visualizations).
