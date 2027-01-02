# EatHealthee design plan

Based on Apple's Human Interface Guidelines and the written rules of three design skills:
Impeccable (iOS and motion parts), unslop by Damir Sokolovsky, and MotionSites. Their bundled
programs were not run and none of their text, media or code is in this repository.

## Direction

- **Product.** People in Malaysia photograph a meal and see its calories and what is left today.
- **Character.** Calm, exact, a little homely.
- **Source.** The pages follow a design picture zs supplied on 2026-12-29 (log in, Today in light and
  dark, Add food, Progress, Me). Stay close to it. Its names, email and figures are examples only.
  Daily nutrition targets, Progress and the weight card follow the written plan of
  2026-12-30, which also set the colours. Left out because the app has neither: units, water reminder.
- **Logo.** An E whose middle bar is a leaf, white on deep green (#146c3a), chosen by zs from eight
  concepts. The same tile in light and dark mode. Do not swap it without asking.

Earlier versions were rejected for looking generated, too plain, for loud colours, and for
odd-looking drawings and logos (bowl, leaf in a ring). Do not bring those back.

- **Nothing without a use.** A row or sentence stays only if it tells the person something they need
  or lets them do something. Averages leave out today, which is not over yet.

## System

- **Alignment (zs, 2026-12-31):** every page uses one frame: 16 px from the edge on phones, at most
  960 px wide on computers, the same edges as the menu bar. Card content starts 16 px (20 on computers) further in;
  headings and notes start at the frame. On computers two columns always split at 7 to 5
  (`splitClass`, `mainClass`, `sideClass`). Cards are 16 px apart (20), groups with a heading 28.
  On Today only the tops of the two columns line up. Never stretch a card to fill a column (zs, 2027-01-02);
  the left column stays in view while the meals scroll.
  Me and all its pages are one column of 672 px in the middle, never two (zs, 2026-12-31).
  Titles of deeper pages are centred on phones and stand beside the arrow on computers.

- **Surfaces:** light grey (#f5f6f4) with white cards that have a trace of an edge; #121212 with
  #1e1e1e cards in dark mode. Today leads with a pale green card (`mintClass`)
  for what is left. The layout comes from the picture zs chose on 2027-01-01 ("第二种设计不错，只是颜色需要调整");
  its dark green card was tried and was too dark on both pages (zs, same day). Do not bring it back.
  Progress has white cards only; the weight is a soft curve (never beyond the points)
  over a pale green wash, on a scale close to the weights; the target is a dashed line when it fits that scale,
  named at the right, after a picture zs sent. Pale green also carries the foods of a meal, the photo
  on Add food and the daily targets on Me.
- **Colour:** one green (#356b4f, #65b88a in dark mode) for what can be tapped. Protein is green, carbs
  blue, fat ochre, everywhere, all muted.
  Red only for errors, deleting, logging out and the calories above a target.
- **Short choices:** two or three short options in a row (Language, Appearance on Me) are buttons side by side
  (`SegmentRow`), chosen by zs on 2027-01-02. No browser dropdown for these.
  Before logging in, the language is a quiet line at the foot of the page (zs, 2027-01-02).
  The coloured part glides to the tapped option (`useGlide`) and the words give way under the finger;
  with reduced motion it changes at once.
- **No data yet:** the chart's card keeps its title and size and shows a grey shape of the chart without
  numbers or dates, one sentence on what is still needed, a mark per day, and one button (`EmptyChart`,
  zs, 2027-01-02). Never "0 so far". Only one strong button on the page.
- **This week:** the first choice on Progress is the calendar week, Monday to Sunday (zs, 2027-01-02). Coming
  days stay empty, today is bold. Bars show from the first day; only the average waits for three days.
- **Icons:** one line weight, 24 × 24 grid, round ends (`Icons.tsx`). The tab that is open has a
  solid icon.
- **Food lists:** words only, no symbol and no photo: name and amount at the left, calories at the right
  end under each other, thin lines between (zs, 2027-01-02).
- **Type:** the system font. Page title 30 bold, section title 19, body 17, small 14. Deeper pages
  have a small centred title beside the arrow back. Numbers tabular.
- **Shape:** cards 16 px, buttons and fields 12 px, tabs of a page a pill. No card inside a card.
- **Fields:** grey, without an outline, with an icon on the log-in pages.
- **Menu (after a written plan zs supplied, 2026-12-31):** computers have a 68 px bar: logo, the three
  pages in the exact middle, Log food at the right. No picture there: it repeated Me (zs). The open page is
  green on a pale green pill that glides to it (zs, 2027-01-02). Phones have three equal tabs, green when open, no pill;
  Log food is a round button above them at the right, on Today and Progress. Settings and Help are
  on Me only. The tapped icon gives a little, and a tap on the open tab goes back to its top.
  Grey names are darker than in the plan, so small text stays readable.
- **Charts:** one title, the main number above, units always, bars on a base line at 0, green up to the
  target and the part above it soft coral, apart by 2 px (not when gaining), past days light green and today dark green, rounded at the top only, a thin dashed target line with its number at the right, a
  legend, the exact value after a tap. On the weight line the nearest weigh-in answers.
- **No weekly insights and no achievements:** zs had both removed (2026-12-31).
- **Copy:** no greetings, no exclamation marks, no hype.

## Motion

One curve, `cubic-bezier(0.22, 1, 0.36, 1)`. Nothing loops. Motion answers a tap or shows a change:

- Buttons sink slightly. Numbers count to their new value. The ring and bars fill.
- The ring on Today fills; eaten and target stand below it.
- Deeper pages come from the right, going back from the left, tabs fade.
- Pop-ups slide up, can be pulled down, and slide away.
- A photo is looked at as soon as it is taken or picked (zs, 2027-01-02): nothing is asked first. The
  result is where amounts, the part eaten and foods the photo hides are put right, without the AI.
- While the AI looks at a photo a thin green line runs over it and a ring turns; no percentage,
  no countdown. After 15 seconds the words change, never the animation.

With "reduce motion" on, only fades and colour changes remain.

## Pages

| Page                     | Leads with                                                                | Then                                                                                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Welcome, log in, sign up | Logo, then one form or one picture                                        | After zs's picture of 2026-12-30: plain white page, outlined fields, one checkbox; the human check stays silent                                                               |
| Set-up                   | One question                                                              | Progress as n / N, round marks, Next at the bottom, a calendar for the birth date (year, month, day); the only consent for health data is on its first page                   |
| Privacy, Terms           | Summary, numbered contents                                                | Short sections in plain words; must match what the app does. No contact section until zs gives an address                                                                     |
| Today                    | The week, the pale green card: what is left, macro bars, eaten and target | One card per meal (name, calories and + on white, foods on pale green), weight; computers put the meals at the right                                                          |
| Progress                 | 7 days (first), 30 days, all; the weight line on white                    | Calories with the target line, then nutrition balance and the BMI and goal date card, always one under the other (zs) ("Not enough data yet" before 4 weigh-ins over 2 weeks) |
| Me                       | Picture and name, my goals (calories, target weight)                      | My plan, preferences, account, support & legal. One page, each function once; Settings in the side menu leads to its preferences                                              |
| Goal & lifestyle         | Goal                                                                      | Pace, activity, body details, health; Save changes stays at the bottom. A target typed in is never replaced without asking                                                    |
| Help & support, About    | Questions by subject; logo and version                                    | No contact until zs gives an address                                                                                                                                          |
| Daily nutrition targets  | Calories                                                                  | Nutrients, water, Adjust targets; the calculation stays closed                                                                                                                |
| Add food                 | Search, three ways in (photo, album, label), meal at the top right        | Recent, often eaten and whole meals to tick, each with its own portion; the bar to add appears once something is ticked                                                       |

Going back (`lib/nav.ts`): the arrow returns to the page that was open before, at the same place, and
closes an open food or photo first. A row never jumps to another tab: the weight log has its own page.
The target weight can be changed on Today, on Progress and on Me, in one pop-up.

Targets a person typed in stay until that person changes them. Averages leave out today until it is
over. A weigh-in is never filled in beforehand.

Unchanged: accounts, existing stored data, how targets are calculated.

## Check before release

Contrast 4.5:1 in both modes, no sideways scrolling from 320 to 1280 px, tap targets 44 px,
English and Chinese, hidden numbers, not logged in, reduced motion.

## Amounts on the photo result

People do not know grams. Each food shows a unit (1 bowl, 6 sticks; less / normal / more when none
fits), a tap offers the amounts, and grams stay behind "Enter exact grams".
Guessed extras ("Was there also…?") were tried twice and dropped by zs on 2027-01-02: do not bring them
back. Other calorie apps let people search for what the photo missed, so the last row of the result does
that, starting with what this person usually has with these foods.

## Menus

A choice from a list opens `Picker` (white rounded card, pale green under the finger, green tick on the
chosen one), never the system's own select or date field: those look different on every computer.

## Questions before something is deleted

One small window (`Confirm.tsx`), after the video zs chose on 2027-01-02. Everything stands on the
left edge, with a × at the top. The title names the action and the thing ("Delete all logs?"), the
text says in bold exactly what is affected, and the red button repeats the action. Cancel comes
first and has the focus. Never "Are you sure?", "Yes" or "No". Deleting one food or weigh-in asks
nothing: it can be undone.
