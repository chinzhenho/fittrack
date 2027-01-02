// Simplified Chinese for the English texts in the code (see i18n.tsx).
// Keys are the exact English texts; {name} placeholders must stay the same.
// Units (kcal, kg, g, ml, cm) are kept as they are, as Malaysian apps usually do.
export const ZH: Record<string, string> = {
  // Navigation and dates
  Today: '今天',
  Yesterday: '昨天',

  'Main menu': '主菜单',
  "This browser can't save data (maybe private browsing). Your logs will be lost when you close the page.":
    '这个浏览器无法保存数据（可能是无痕模式）。关闭页面后，你的记录会消失。',
  Progress: '进度',
  Me: '我的',
  January: '一月',
  February: '二月',
  March: '三月',
  April: '四月',
  May: '五月',
  June: '六月',
  July: '七月',
  August: '八月',
  September: '九月',
  October: '十月',
  November: '十一月',
  December: '十二月',

  // Progress
  Optional: '选填',
  Updated: '已更新',
  Now: '现在',
  'Not set': '未设定',
  Maintain: '维持',
  'Weight log': '体重记录',

  "You've hidden calorie and weight numbers, so only habits and logging are shown. Turn them back on in":
    '你隐藏了热量和体重数字，所以这里只显示记录情况。可以在这里重新打开：',

  Start: '开始',

  Goal: '目标',

  'Log one more weigh-in to draw your trend.': '再记录一次体重，就能看到趋势。',
  'Show less': '收起',
  '✓ Based on your logs from {from} – {to}, your current target of {kcal} kcal fits. No change needed.':
    '✓ 从你 {from} – {to} 的记录来看，目前 {kcal} kcal 的目标很合适，不用调整。',
  Suggested: '建议',
  'kcal / day': 'kcal / 天',
  'From {from} – {to} ({days} days), your complete days averaged {intake} kcal and your trend weight changed {change} kg. That suggests you burn about {tdee} kcal, so we suggest raising your target.':
    '{from} – {to}（共 {days} 天），在记录完整的日子里，你平均每天摄取 {intake} kcal，趋势体重变化了 {change} kg。由此估算，你每天大约消耗 {tdee} kcal，建议调高目标。',
  'From {from} – {to} ({days} days), your complete days averaged {intake} kcal and your trend weight changed {change} kg. That suggests you burn about {tdee} kcal, so we suggest lowering your target.':
    '{from} – {to}（共 {days} 天），在记录完整的日子里，你平均每天摄取 {intake} kcal，趋势体重变化了 {change} kg。由此估算，你每天大约消耗 {tdee} kcal，建议调低目标。',
  'This is an estimate: missed foods, water changes or hormonal cycles all affect it.':
    '这只是估算，漏记食物、体内水分变化或生理周期都会影响结果。',
  "It is set at your safety floor of {v1} kcal and won't go lower. ":
    '这已经是你的安全下限 {v1} kcal，不会再调低。',
  'Your target only changes if you tap "Use suggestion", and the old one stays in your history.':
    '只有按下「采用建议」才会更改目标，旧目标会保留在历史记录里。',
  'Done. Your new daily target is {v1} kcal': '已更新，新的每日目标是 {v1} kcal',
  'Use suggestion': '采用建议',
  "Target kept. We'll review again in two weeks.": '目标保持不变，两周后会再检查一次。',
  'Keep current target': '保持现有目标',
  'Calorie target check': '热量目标检查',
  'Is your daily calorie target right for you?': '你的每日热量目标合适吗？',

  'Weight saved for {v1}': '已保存{v1}的体重',
  'Edit weigh-in': '编辑体重记录',

  None: '无',

  Waist: '腰围',
  'This day already has a weigh-in; saving will replace it.': '这天已有体重记录，保存后会覆盖。',
  'Save changes': '保存更改',

  'No weigh-ins yet.': '还没有体重记录。',
  cm: 'cm',
  'Edit weight for {date}': '编辑 {date} 的体重',

  'Deleted weigh-in for {v1}': '已删除 {v1} 的体重记录',

  // Onboarding
  EatHealthee: 'EatHealthee',
  Back: '返回',
  'Get started': '开始使用',
  and: '和',
  Next: '下一步',
  'Date of birth': '出生日期',
  'about {v1} kg a week': '每周约 {v1} kg',
  'Pregnant or breastfeeding': '怀孕或哺乳中',
  'Kidney disease': '肾脏疾病',
  'Height (cm)': '身高（cm）',
  'Weight (kg)': '体重（kg）',
  'Diagnosed with, or being treated for, an eating disorder': '确诊饮食失调，或正在接受治疗',
  "Your protein target will be fixed at 0.8 g per kg. Please follow your doctor's or dietitian's advice.":
    '你的蛋白质目标会固定为每公斤 0.8 g。请遵从医生或营养师的建议。',
  '{r}% of body weight a week': '每周体重的 {r}%',
  'Target weight (kg)': '目标体重（kg）',
  'Target weight must be below your current weight.': '目标体重必须低于你现在的体重。',
  'Target weight must be above your current weight.': '目标体重必须高于你现在的体重。',
  'Change goal': '更改目标',
  'None of these': '以上都没有',
  Skip: '跳过',

  // Today
  'Log food': '记录饮食',
  "The human check isn't set up for this web address yet, so you can't continue here.":
    '这个网址还没有开通真人验证，暂时无法继续。',
  "Your latest logs aren't saved to your account yet. Connect to the internet, then log out.":
    '最新的记录还没有保存到你的账号。请先连上网络，再退出登录。',
  eaten: '已吃',

  Laksa: '叻沙',

  kg: 'kg',
  Close: '关闭',
  Cancel: '取消',
  'Weight must be 30 to 300 kg.': '体重必须在 30 到 300 kg 之间。',
  'Weigh-in': '称重',
  Weight: '体重',
  kcal: 'kcal',
  Save: '保存',
  'Weight must be 30–300 kg.': '体重必须在 30–300 kg 之间。',
  Edit: '编辑',
  Underweight: '偏瘦',
  Healthy: '健康',
  Overweight: '超重',
  Obese: '肥胖',

  'Your weight trend has moved 2 kg or more': '你的体重趋势变化了至少 2 kg',
  'You can recalculate your daily target from your latest trend weight.':
    '可以用最新的趋势体重，重新计算每日目标。',
  'Recalculate target': '重新计算目标',

  Nutrition: '营养',

  BMI: 'BMI',
  'Goal reached': '已达成目标',
  '{n} kg to go': '还差 {n} kg',
  'Set a target weight': '设定目标体重',

  "Log today's weight": '记录今天的体重',
  'Most accurate in the morning, after the toilet and before eating':
    '早上上完厕所、吃早餐前称最准确',

  'Save weight': '保存体重',

  // Camera
  'Snap your food': '拍下你的食物',
  'Close camera': '关闭相机',

  'Fit the whole meal in, with the plate if you can': '把整份餐点拍进画面，最好连盘子一起',
  'Opening the camera…': '正在打开相机…',
  "Can't open the camera here (camera permission may be off). Use the button below to take a photo, or pick one from your album.":
    '无法打开相机（可能没有开启相机权限）。请用下面的按钮拍照，或从相册选一张。',
  'Use the phone camera': '使用手机相机',
  'What is it? (optional)': '这是什么？（选填）',
  'What is it? (optional) e.g. kopi O, half rice': '这是什么？（选填）例如：咖啡乌、半碗饭',
  'Clear note': '清除备注',
  'Quick notes': '快速备注',
  Album: '相册',
  'Take photo': '拍照',
  Manual: '手动',

  // Diary
  Meal: '餐别',
  '(optional)': '（选填）',
  Amount: '分量',
  'Must be 1 to 5000 g': '必须在 1 到 5000 g 之间',
  Name: '名称',

  'Choose a date, now {v1}': '选择日期，目前是 {v1}',

  'Back to today': '回到今天',

  '{n} item': '{n} 项',
  '{n} items': '{n} 项',

  'Add to {v1}': '加到{v1}',

  'Deleted {name}': '已删除 {name}',
  'Edit {name}': '编辑 {name}',
  'About {v1} kcal': '约 {v1} kcal',
  'e.g. tea time': '例如：下午茶',
  Delete: '删除',

  // Charts and calendar
  'No weigh-ins in this period. Try a longer range.':
    '这段时间没有体重记录，可以选更长的时间看看。',
  'Previous month': '上个月',
  'Next month': '下个月',
  'Earlier years': '更早的年份',
  'Later years': '更近的年份',
  Year: '年份',
  Logged: '已记录',
  'Complete day': '完整记录日',

  // This week

  'Previous week': '上一周',
  'Next week': '下一周',
  'You logged food on {days}': '你记录了饮食的日子：{days}',
  '{n} of {total} day': '{total} 天中的 {n} 天',
  '{n} of {total} days': '{total} 天中的 {n} 天',

  'not logged': '未记录',
  'Average calories a day': '每天平均热量',
  'Average protein a day': '每天平均蛋白质',
  'Weigh in twice in a week to see it': '一周记录两次体重就能看到',

  'Week of {v1}': '{v1} 那一周',

  // Report
  target: '目标',
  'On track': '达标',
  'Under target': '低于目标',
  'Over target': '超过目标',
  'Weight change': '体重变化',
  Protein: '蛋白质',
  Target: '目标',
  Carbs: '碳水',
  Fat: '脂肪',
  '{v1} kg': '{v1} kg',
  Date: '日期',
  'Last 30 days': '最近 30 天',
  'Last 90 days': '最近 90 天',
  Everything: '全部',
  'Calories per day': '每天热量',
  'No weigh-ins in this period.': '这段时间没有体重记录。',
  'Data file download started': '已开始下载数据文件',
  'Your report': '你的报告',
  '30 days fit on one page. Tap Save as PDF, then choose "Save as PDF" (on iPhone: tap Share, then Save to Files).':
    '30 天的内容刚好一页。按「保存为 PDF」，再选择「另存为 PDF」（iPhone：按分享，再选「存储到文件」）。',
  Period: '期间',
  'Extra pages': '附加页面',
  'Include each food I ate': '列出我吃过的每样食物',
  'Adds a food list after the summary page': '在摘要页后面附上食物清单',
  'Save as PDF': '保存为 PDF',
  'EatHealthee report': 'EatHealthee 报告',
  'kcal/day': 'kcal/天',
  'Days with food logged': '有记录饮食的天数',
  'Average calories': '平均热量',
  'Average protein': '平均蛋白质',
  'Average a day vs target': '每日平均与目标对比',
  'Day by day': '每日明细',
  'Food you ate': '你吃过的食物',
  'No food logged in this period.': '这段时间没有饮食记录。',
  'Download the raw data file instead (JSON, for backups)':
    '改为下载原始数据文件（JSON，用于备份）',

  // Form controls
  'Hide password': '隐藏密码',
  'Show password': '显示密码',
  'you@example.com': 'you@example.com',
  'At least 8 characters': '至少 8 个字符',
  'Decrease {label}': '减少{label}',
  'Increase {label}': '增加{label}',

  // Water

  "You have a kidney condition, so please follow your doctor's advice on how much to drink.":
    '你有肾脏问题，喝多少水请遵从医生的建议。',
  Water: '喝水',
  Adjust: '调整',

  'Water guide settings': '喝水建议设置',

  'Activity and environment': '活动量和环境',

  ml: 'ml',
  'Sip little and often. No need to count every cup; drink before you feel thirsty.':
    '少量多次地喝。不用每杯都数，口渴之前就喝。',

  'Air-conditioned, mostly sitting': '在冷气房，大多坐着',
  'Normal activity': '一般活动量',
  'Active, outdoors or sweat a lot': '活动多、在户外或很会出汗',

  // Pages after the design picture

  'left today': '今天还能吃',
  'over target': '超过目标',
  'still to eat': '还要吃',
  'extra, target reached': '已达标，多吃了',
  'of {n} meals logged': '餐已记录（共 {n} 餐）',

  'See all': '查看全部',
  'Name this meal, e.g. tea time (optional)': '给这餐取个名字，例如下午茶（可不填）',
  'Foods you ate': '吃过的食物',
  Recent: '最近',
  'Often eaten': '常吃',
  'Whole meals': '整餐',
  'Foods you log on two days or more appear here.': '在两天或以上记录过的食物，会出现在这里。',
  'Meals with two foods or more appear here.': '有两种或以上食物的餐，会出现在这里。',
  '1 food': '1 种食物',
  '{n} foods': '{n} 种食物',
  'about {kcal} kcal': '约 {kcal} kcal',
  'Something wrong? Tell the AI': '哪里不对？告诉 AI',
  'Another photo': '换一张',
  'How much of the meal did you eat?': '整餐你吃了多少？',
  'All of it': '全部',
  'Add a missing food': '添加漏掉的食物',
  'Exact amount': '准确分量',
  'From album': '从相册选',
  'Recent foods': '最近吃过',
  'Try these': '常见食物',
  'Portion size': '分量',
  'Scan food': '拍照识别',
  'Use AI photo recognition': '用 AI 识别食物和热量',

  // Today and food search

  'Search food': '搜索食物',
  'Search food, e.g. nasi lemak': '搜索食物，例如椰浆饭',
  Results: '搜索结果',
  'Add {name}': '添加{name}',

  // AI photo errors
  Reason: '原因',
  'Please log in to use AI food snaps (free).': '登录后就能使用 AI 拍照识别（免费）。',

  'Connection problem. Please check and try again.': '网络连接有问题，请检查后再试。',
  "Can't read this image. Please try another one.": '无法读取这张图片，请换一张试试。',

  // Account errors
  'Wrong email or password.': '电邮或密码错误。',
  'Please click the confirmation link in your email first, then log in.':
    '请先点击确认邮件里的链接，然后再登录。',
  'This email is already registered. Please log in.': '这个电邮已经注册过，请直接登录。',

  'Too many emails sent. Please try again in an hour.': '邮件发送次数太多，请一小时后再试。',
  'Please wait {n} seconds, then try again.': '请等 {n} 秒后再试。',
  'The new password must be different from the old one.': '新密码必须和旧密码不同。',
  "This email address can't be used. Please check it, or try another one.":
    '这个电邮地址无法使用。请检查一下，或换一个试试。',
  "We can't send email to this address yet. Please try again later.":
    '我们暂时无法发送邮件到这个地址。请稍后再试。',
  "We couldn't send the confirmation email. Please try again later.":
    '确认邮件发送失败。请稍后再试。',
  'New sign-ups are closed at the moment.': '目前暂停新用户注册。',
  "Can't reach the server. Please check your connection.": '无法连接服务器。请检查你的网络。',
  'Something went wrong ({code}). Please try again later.': '出了点问题（{code}）。请稍后再试。',
  'Something went wrong. Please try again later.': '出了点问题。请稍后再试。',
  "We couldn't confirm you're human. Please try again.": '真人验证没有通过，请再试一次。',
  "We couldn't check that you're human. Check your connection, then":
    '无法完成真人验证。请检查网络，然后',
  'try again': '再试一次',
  'Delete failed. Check your connection and try again. Your records were not deleted.':
    '删除失败。请检查网络后再试。你的记录没有被删除。',
  'Not logged in.': '你还没有登录。',
  'Account deletion is not enabled on the server yet. Your account and data were not deleted.':
    '服务器还没有开通删除账号的功能。你的账号和数据没有被删除。',
  'Delete failed. Check your connection and try again. Your account and data were not deleted.':
    '删除失败。请检查网络后再试。你的账号和数据没有被删除。',
  'Maintain weight': '维持体重',
  Sedentary: '久坐',
  'Desk job, little or no exercise': '办公室工作，很少或没有运动',
  'Exercise 1–3 days a week, or a job on your feet': '每周运动 1–3 天，或工作需要久站',
  'Exercise 3–5 days a week, or a job with lots of walking': '每周运动 3–5 天，或工作需要经常走动',
  'Very active': '很活跃',
  'Exercise 6–7 days a week, or physical work': '每周运动 6–7 天，或从事体力工作',
  'Extra active': '非常活跃',
  'Physical work plus daily training': '从事体力工作，而且每天训练',
  'The calorie deficit is capped at 25% of your estimated TDEE.':
    '热量缺口最多是估算 TDEE 的 25%。',
  'Raised to the safety floor of {floor} kcal (never below your estimated BMR, or 1,200 / 1,500 kcal). Progress will be slower than the pace you chose.':
    '已调高到安全下限 {floor} kcal（绝不低于你估算的 BMR，或 1,200 / 1,500 kcal）。进度会比你选择的速度慢。',
  'Your safety floor is above your estimated TDEE, so the target is maintenance for now. Try adding daily activity, or talk to a dietitian.':
    '你的安全下限高于估算的 TDEE，所以目前的目标是维持体重。可以试着增加日常活动，或咨询营养师。',
  'The calorie surplus is capped at 500 kcal a day.': '热量盈余最多为每天 500 kcal。',
  'Protein is capped at 35% of total calories.': '蛋白质最多占总热量的 35%。',
  'Fat was lowered (not below 20%) so carbs stay at 130 g or more.':
    '已调低脂肪（不低于 20%），让碳水保持在 130 g 或以上。',
  'The neutral formula averages the male and female versions, so it may be less precise.':
    '中性公式是男性和女性公式的平均值，所以可能没那么准确。',
  'Carbs are below 130 g (the adult recommended intake). Consider adjusting your goal.':
    '碳水低于 130 g（成人建议摄取量）。可以考虑调整你的目标。',
  'Fat loss is not recommended right now': '现在不建议减脂',
  'Your BMI is below 18.5. You can choose "Maintain weight" or "Gain weight" instead.':
    '你的 BMI 低于 18.5。可以改选「维持体重」或「增重」。',
  'Target weight too low': '目标体重过低',
  'This target weight means a BMI below 18.5. Please choose a higher target.':
    '这个目标体重的 BMI 会低于 18.5。请选择更高的目标。',
  'No calorie deficit during pregnancy or breastfeeding': '怀孕或哺乳期间不设热量缺口',
  'Your nutrition needs are different during this time. Please talk to a doctor or registered dietitian first. You can still choose "Maintain weight".':
    '这段时间你的营养需求不一样。请先咨询医生或注册营养师。你仍然可以选择「维持体重」。',
  "For your safety, we don't offer a calorie deficit": '为了你的安全，我们不会设热量缺口',
  'If you need support, please reach out to a healthcare professional. You can still choose "Maintain weight".':
    '如果你需要帮助，请联系专业医护人员。你仍然可以选择「维持体重」。',
  'Enter a valid date of birth; age must be 18 to 100.':
    '请输入正确的出生日期；年龄必须在 18 到 100 岁之间。',
  'Height must be 120 to 230 cm.': '身高必须在 120 到 230 cm 之间。',
  'Please choose a weekly pace.': '请选择每周的速度。',
  'Please check what you entered.': '请检查你输入的内容。',

  // Me
  'Lose fat': '减脂',
  'Build muscle': '增肌',
  'Gain weight': '增重',
  Light: '浅色',
  'Log in': '登录',
  'Sign up': '注册',
  Email: '电邮',
  'Change password': '修改密码',
  'Data sources': '数据来源',
  'Health disclaimer': '健康免责声明',
  'Privacy policy': '隐私政策',
  'Syncing…': '同步中…',
  '✓ Your logs are synced to your account': '✓ 你的记录已同步到账号',
  "You're offline: logs are saved on this device and sync when you reconnect.":
    '你现在离线：记录会先保存在这部设备，重新连上网络后会同步。',
  'Sync failed. It will retry automatically.': '同步失败，会自动重试。',
  Initial: '初始',
  'Profile update': '资料更新',
  Adjusted: '已调整',
  'Old and new targets': '新旧目标',
  Item: '项目',
  New: '新',
  'The new target starts today. Past food logs and target history are kept unchanged.':
    '新目标从今天开始，之前的饮食记录和目标历史不会改变。',
  'Keep current plan': '保持现有计划',
  'Open the downloaded file to add the reminders to your calendar':
    '打开下载的文件，把提醒加到你的日历',
  Reminders: '提醒',
  "Reminders are added to your phone's calendar (iPhone Calendar, Google Calendar or Outlook). To change or stop them later, edit or delete the EatHealthee events there.":
    '提醒会加到手机的日历（iPhone 日历、Google 日历或 Outlook）。之后想更改或停止，在日历里编辑或删除 EatHealthee 的事件就可以。',
  '{label} reminder time': '{label}提醒时间',
  'Add to my calendar': '加到我的日历',
  Saved: '已保存',
  'Updated. Your new daily target is {v1} kcal': '已更新，新的每日目标是 {v1} kcal',
  'Kept your current plan. Nothing changed.': '计划保持不变。',
  Nickname: '昵称',
  'What should we call you?': '怎么称呼你？',
  'Avatar {a}': '头像 {a}',
  Account: '账号',
  'Logging out…': '正在退出登录…',
  'Log out': '退出登录',
  'Type DELETE to confirm': '输入「删除」确认',
  'Deleting…': '正在删除…',
  'Delete account': '删除账号',
  'Body details': '身体资料',
  Male: '男性',
  Female: '女性',
  Height: '身高',
  'Target weight': '目标体重',

  'Must be below your current weight': '必须低于你现在的体重',
  'Must be above your current weight': '必须高于你现在的体重',
  'Current weight': '目前体重',
  Hidden: '已隐藏',

  'Goal & lifestyle': '目标与生活方式',
  'Your goal': '你的目标',
  'Eat a little less than you burn': '吃得比消耗少一点',
  'Keep your weight steady': '让体重保持稳定',
  'More protein, a small surplus': '多吃蛋白质，热量稍微多一点',
  'Eat a little more than you burn': '吃得比消耗多一点',
  Pace: '速度',
  'A slower pace is easier to keep up and helps you keep muscle.':
    '慢一点比较容易坚持，也有助于保留肌肉。',
  'How active are you?': '你平时的活动量如何？',
  'Count your job and exercise together.': '把工作和运动一起算进去。',
  'Eating disorder': '饮食失调',
  'diagnosed or in treatment': '已诊断或正在治疗',

  'Edit profile': '编辑个人资料',
  'No nickname yet': '还没有昵称',
  Guest: '访客',
  'Not logged in': '未登录',

  'Daily nutrition targets': '每日营养目标',

  Appearance: '外观',
  Language: '语言',

  Dark: '深色',
  'Hide calories and weight': '隐藏热量和体重',
  'Privacy & data': '隐私与数据',
  'Your data': '你的数据',
  "This browser can't save data (maybe private browsing).":
    '这个浏览器无法保存数据（可能是无痕模式）。',
  'Download my data': '下载我的数据',

  'All logs deleted': '所有记录已删除',
  'Delete logs': '删除记录',
  'Delete all health records': '删除所有健康记录',
  'Delete all my logs': '删除我所有的记录',
  'Delete everything on this device?': '要删除这部设备上的所有内容吗？',
  'Delete everything': '全部删除',
  'Delete everything on this device': '删除这部设备上的所有内容',
  'No daily target yet. Please finish setting up your profile first.':
    '还没有每日目标。请先完成个人资料设置。',

  'Basal metabolic rate (BMR):': '基础代谢率（BMR）：',
  'What your body burns in a day at complete rest, using the Mifflin–St Jeor equation:':
    '身体在完全休息时一天消耗的热量，使用 Mifflin–St Jeor 公式：',
  '10 × weight + 6.25 × height − 5 × age': '10 × 体重 + 6.25 × 身高 − 5 × 年龄',
  'Formula:': '公式：',
  ' (average of the male and female constants)': '（男性和女性常数的平均值）',
  'Total daily energy expenditure (TDEE):': '每日总消耗（TDEE）：',
  'Adjusted from your real intake and weight trend, so it fits you better than the formula alone.':
    '已根据你实际的摄取量和体重趋势调整，比单用公式更适合你。',
  'BMR × activity factor {factor} ({name}).': 'BMR × 活动系数 {factor}（{name}）。',
  'Goal adjustment:': '目标调整：',
  '{v1}{v2} kcal': '{v1}{v2} kcal',
  ', about {ratePctPerWeek}% of body weight a week': '，约每周体重的 {ratePctPerWeek}%',
  'The deficit is at most 25% of TDEE.': '热量缺口最多为 TDEE 的 25%。',
  'The surplus is at most 500 kcal a day.': '热量盈余最多为每天 500 kcal。',
  'Safety floor:': '安全下限：',
  'Your daily target never goes below your BMR, or below 1,200 (female) / 1,500 (male, neutral) kcal.':
    '你的每日目标绝不会低于你的 BMR，也不会低于 1,200（女性）/ 1,500（男性、中性）kcal。',
  'Adjustments made in this calculation': '这次计算做过的调整',
  'The formula is only a starting point; everyone burns a little differently. Once you have enough logs, Progress → Target suggestion fine-tunes it from your real data.':
    '公式只是起点；每个人的消耗都有点不同。记录够多后，「进度 → 目标建议」会根据你的真实数据微调。',
  'Full method ›': '完整方法 ›',
  'Recalculate with your latest weight': '用最新体重重新计算',
  'Log a weigh-in first to recalculate.': '请先记录体重，再重新计算。',
  '✓ Your latest weight of {kg} kg gives the same target. No update needed.':
    '✓ 用你最新的体重 {kg} kg 算出来的目标一样，不需要更新。',
  'Your target was set at {then} kg and your latest weight is {now} kg. Preview the old and new targets before deciding.':
    '你的目标是按 {then} kg 设定的，而你最新的体重是 {now} kg。决定前可以先预览新旧目标。',
  'Preview recalculated target': '预览重新计算的目标',
  'Target history': '目标历史',
  '· weight': '· 体重',
  protein: '蛋白质',

  // Reminders (calendar events)
  'Open EatHealthee: {url}': '打开 EatHealthee：{url}',
  'This is how it looks on your phone': '手机上的提醒大概是这样',
  Repeat: '重复',
  'Every day': '每天',
  'Monday to Friday': '周一到周五',
  'Needs an update': '需要更新',
  'Calendar file made: {date}': '日历文件已生成：{date}',
  'The reminders in your calendar are still in the other language. Delete the old EatHealthee events there, then add them again.':
    '日历里的提醒还是另一种语言。请先在日历里删除旧的 EatHealthee 事件，再重新添加。',
  'You changed something since. Delete the old EatHealthee events in your calendar, then add them again.':
    '你之后改过设定。请先在日历里删除旧的 EatHealthee 事件，再重新添加。',
  'Weigh yourself': '称体重',
  'Log your breakfast': '记录早餐',
  'Log your lunch': '记录午餐',
  'Log your dinner': '记录晚餐',

  // Meals and calorie gap
  Breakfast: '早餐',
  Lunch: '午餐',
  Dinner: '晚餐',
  'Still to eat': '还要吃',
  'Target reached, extra': '已达标，多出',
  'Left to eat': '还可以吃',

  "Today's weight": '今天的体重',
  Meals: '餐点',
  'A new target suggestion is ready': '新的目标建议已准备好',
  'See suggestion': '查看建议',

  // Add food
  Calories: '热量',
  'Enter a food name.': '请输入食物名称。',
  'Calories per 100 g must be 0 to 900 kcal.': '每 100 g 的热量必须在 0 到 900 kcal 之间。',
  'Protein, carbs and fat per 100 g must each be 0 to 100 g.':
    '每 100 g 的蛋白质、碳水和脂肪都必须在 0 到 100 g 之间。',
  'Protein, carbs and fat per 100 g cannot add up to more than 100 g.':
    '每 100 g 的蛋白质、碳水和脂肪加起来不能超过 100 g。',
  'Sodium must be 0 to 40,000 mg.': '钠必须在 0 到 40,000 mg 之间。',
  'Last time': '上次',
  'Added to {where}: {name}': '已加到{where}：{name}',
  'For {v1}': '{v1}',
  'Add food': '添加食物',
  'Name this meal': '为这一餐命名',
  'e.g. tea time, supper': '例如：下午茶、宵夜',
  'Source: {sourceRef} (verified)': '来源：{sourceRef}（已核实）',
  'Source: Singapore Health Promotion Board {sourceRef}': '来源：新加坡保健促进局 {sourceRef}',
  'Source: {sourceRef}': '来源：{sourceRef}',
  'Source: your own entry from a food label': '来源：你根据食品标签自己输入',
  '{label}: about {g} g': '{label}：约 {g} g',
  'Add to {where}': '加到{where}',
  'Added {n} item to {where}, about {kcal} kcal': '已加 {n} 项到{where}，约 {kcal} kcal',
  'Added {n} items to {where}, about {kcal} kcal': '已加 {n} 项到{where}，约 {kcal} kcal',

  'Enter manually': '手动输入',
  'For packaged food, enter the label values. Most accurate.':
    '包装食品可以直接输入标签上的数值，最准确。',
  '+ Enter': '+ 输入',

  "Photos are shrunk and sent to Google Gemini (or Cloudflare AI as a backup) for analysis. Photos are not kept, by our servers or in your food log, but Google's free service may use uploads to improve its products. Please keep faces and personal details out of the shot.":
    '照片会先缩小，再传给 Google Gemini（或备用的 Cloudflare AI）分析。照片不会保存在我们的服务器，也不会留在你的饮食记录里，但 Google 的免费服务可能会用上传的内容改进产品。请不要拍到人脸和个人资料。',
  'I understand, analyse my photo': '我明白了，分析我的照片',
  'I understand, start using AI snaps': '我明白了，开始使用 AI 拍照识别',
  'Your food photo': '你的食物照片',
  'What is it?': '这是什么？',
  'e.g. kopi O, half rice': '例如：咖啡乌、半碗饭',
  "Telling the AI what the photo can't show makes it more accurate.":
    '照片看不出来的细节可以告诉 AI，结果会更准确。',
  'Analyse photo': '分析照片',

  'Try again': '再试一次',
  'Wrong food or amount? Add a note and re-analyse': '食物或分量不对？加个备注重新分析',

  'Note for the AI': '给 AI 的备注',
  'Re-analyse': '重新分析',
  "This doesn't look like food. Please try another photo.": '这看起来不像食物。请换一张照片试试。',
  "The AI isn't sure. Please check the names and amounts.": 'AI 不太确定。请检查名称和分量。',
  'Include {name}': '包括{name}',
  'Calories from nutrition database': '热量来自营养数据库',
  'AI-estimated calories': 'AI 估算的热量',
  ' · protein {v1} g · carbs {v2} g · fat {v3} g': ' · 蛋白质 {v1} g · 碳水 {v2} g · 脂肪 {v3} g',
  'AI estimates can be off, mostly on portion size.': 'AI 估算可能有误差，主要是分量。',
  'Add to {where} (about {kcal} kcal)': '加到{where}（约 {kcal} kcal）',
  'No matching foods.': '没有相符的食物。',
  'New custom food': '新的自定义食物',
  'Enter the "per 100 g" values from the nutrition label. Only you can see this food.':
    '输入营养标签上「每 100 g」的数值。只有你看得到这个食物。',
  'e.g. Gardenia bread': '例如：Gardenia 面包',
  'Per 100 g': '每 100 g',
  'Please fill in calories, protein, carbs and fat.': '请填写热量、蛋白质、碳水和脂肪。',
  'Save and choose': '保存并选择',

  // Plan periods
  'This week': '本周',
  'Last week': '上周',

  // Info pages
  'AI photo calories': 'AI 拍照算热量',
  'Last updated:': '最后更新：',
  'Every number comes from published formulas you can check (formula version':
    '每个数字都来自你可以查证的公开公式（公式版本',
  '). They are estimates, not exact measurements of your body.':
    '）。它们是估算值，不是你身体的精确测量。',
  'Basal metabolic rate (BMR)': '基础代谢率（BMR）',
  'We use the Mifflin–St Jeor equation (1990): 10 × weight kg + 6.25 × height cm − 5 × age + s. The male formula uses s = +5 and the female formula s = −161; the neutral option uses their average, −78 (a product choice that may be less precise). For most adults the equation is within about ±10%.':
    '我们使用 Mifflin–St Jeor 公式（1990）：10 × 体重 kg + 6.25 × 身高 cm − 5 × 年龄 + s。男性公式 s = +5，女性公式 s = −161；中性选项使用两者的平均值 −78（这是产品上的选择，可能没那么准确）。对大多数成年人，这个公式的误差约在 ±10% 以内。',
  'Total daily energy expenditure (TDEE)': '每日总消耗（TDEE）',
  'BMR × activity factor: sedentary 1.2, light 1.375, moderate 1.55, very active 1.725, extra active 1.9. The factor already includes exercise, so exercise calories are not added back to your budget, which would count them twice.':
    'BMR × 活动系数：久坐 1.2、轻度 1.375、中等 1.55、很活跃 1.725、非常活跃 1.9。系数已包括运动，所以运动消耗的热量不会再加回你的额度，否则会重复计算。',
  'Daily calorie target': '每日热量目标',
  'Based on the weekly weight change you choose, using about 7,700 kcal per kg as a starting estimate.':
    '根据你选择的每周体重变化，以每公斤约 7,700 kcal 作为初步估算。',
  'A fat-loss deficit is at most 25% of TDEE; a weight-gain surplus is at most 500 kcal a day.':
    '减脂的热量缺口最多为 TDEE 的 25%；增重的热量盈余最多为每天 500 kcal。',
  'Safety floor: never below your estimated BMR, and never below 1,200 kcal (female formula) or 1,500 kcal (male and neutral). If the floor is above your TDEE, the target is maintenance.':
    '安全下限：绝不低于你估算的 BMR，也绝不低于 1,200 kcal（女性公式）或 1,500 kcal（男性和中性）。如果下限高于你的 TDEE，目标就是维持体重。',
  'No fat-loss target when BMI is below 18.5 (Malaysian Ministry of Health Asian cut-off), and no calorie deficit during pregnancy, breastfeeding or with a history of eating disorders.':
    'BMI 低于 18.5 时不设减脂目标（马来西亚卫生部的亚洲标准），怀孕、哺乳或有饮食失调病史时也不设热量缺口。',
  Macronutrients: '三大营养素',
  'Protein per kg of body weight (1.6 g/kg by default for fat loss and muscle gain, 1.4 for weight gain, 1.2 for maintenance). At BMI 27.5 or above, the weight for BMI 25 is used. At most 35% of calories. Fixed at 0.8 g/kg with kidney disease.':
    '蛋白质按每公斤体重计算（减脂和增肌默认 1.6 g/kg，增重 1.4，维持 1.2）。BMI 27.5 或以上时，改用 BMI 25 对应的体重计算。最多占热量的 35%。有肾脏疾病时固定为 0.8 g/kg。',
  'Fat is 25% of calories (range 20–35%); carbs make up the rest, kept at 130 g or more where possible.':
    '脂肪占热量的 25%（范围 20–35%）；其余是碳水，尽量保持在 130 g 或以上。',
  'Energy: protein and carbs 4 kcal/g, fat 9 kcal/g.':
    '能量：蛋白质和碳水 4 kcal/g，脂肪 9 kcal/g。',
  'Trend weight and target suggestions': '趋势体重和目标建议',
  'Water guide': '喝水建议',
  'Based on body weight: about 35–40 ml per kg for normal activity, 30–35 ml for mostly sitting in air-conditioning, and 40–45 ml if you are active or sweat a lot (choose with "Adjust" under Me > Daily nutrition targets). It is a practical guide, not a strict number; drink more in hot weather. With kidney or heart conditions, follow your doctor\'s advice.':
    '根据体重计算：一般活动量每公斤约 35–40 ml，大多坐在冷气房约 30–35 ml，活动多或很会出汗约 40–45 ml（可在「我的 → 每日营养目标」的饮水卡片按「调整」选择）。这是实用的参考，不是严格的数字；天气热时请多喝。有肾脏或心脏问题时，请遵从医生的建议。',
  'Food data': '食物数据',
  "Built-in local dishes (nasi lemak, roti canai, chicken rice and more) come from the Singapore Health Promotion Board's SG FoodID database; basic ingredients come from USDA FoodData Central (SR Legacy, public domain). Each item shows its source ID. Custom foods are entered by you from food labels and only you can see them.":
    '内置的本地菜（椰浆饭、印度煎饼、海南鸡饭等）来自新加坡保健促进局的 SG FoodID 数据库；基本食材来自 USDA FoodData Central（SR Legacy，公共领域）。每一项都会显示来源编号。自定义食物是你根据食品标签输入的，只有你看得到。',
  'Photos are analysed by AI vision models (Google Gemini free tier; when busy, backup models are tried in turn, ending with Cloudflare Workers AI). The AI lists each food and estimates its weight in grams; an optional note you type (for example "half rice") is sent with the photo. If a food matches a dish in the database above, its calories use the database\'s lab values and only the amount comes from the AI; other foods use the AI\'s estimate. Impossible numbers are removed (for example more nutrients than the food weighs), and calories are checked against protein, carbs and fat (4/4/9 kcal/g). Portion estimates from photos can be 20–30% off, so please check and adjust each time.':
    '照片由 AI 视觉模型分析（Google Gemini 免费版；忙碌时会依次尝试备用模型，最后是 Cloudflare Workers AI）。AI 会列出每样食物，并估算它的重量（克）；你输入的备注（例如「半碗饭」）会和照片一起送出。如果食物和上面数据库里的菜相符，热量会用数据库的实验室数值，只有分量来自 AI；其他食物则用 AI 的估算。不合理的数字会被去除（例如营养素比食物本身还重），热量也会和蛋白质、碳水、脂肪（4/4/9 kcal/g）对照检查。照片估算的分量可能有 20–30% 的误差，所以每次都请检查和调整。',
  'EatHealthee is a health and lifestyle tool. It is not a medical device and does not provide medical diagnosis, treatment or prescriptions.':
    'EatHealthee 是健康和生活方式工具，不是医疗器材，也不提供医疗诊断、治疗或处方。',
  'All calorie, nutrient and water guidance is an estimate based on published formulas and the details you provide, and may differ from your actual needs.':
    '所有热量、营养和喝水建议，都是根据公开公式和你提供的资料得出的估算，可能和你的实际需要不同。',
  'If you have any medical condition, are pregnant or breastfeeding, take medicine that affects weight or blood sugar, or have had an eating disorder, talk to a doctor or registered dietitian before changing your diet or exercise.':
    '如果你有任何健康问题、正在怀孕或哺乳、服用会影响体重或血糖的药物，或曾有饮食失调，请在改变饮食或运动前咨询医生或注册营养师。',
  'This service is only for people aged 18 or over.': '本服务只供 18 岁或以上人士使用。',
  'How we use it': '我们如何使用',
  'Your rights': '你的权利',

  'Local dish nutrition': '本地菜营养',
  'Contains information from the Singapore Food Insights Database (SG FoodID), Health Promotion Board, accessed on':
    '包含来自新加坡保健促进局 Singapore Food Insights Database（SG FoodID）的资料，取用日期：',
  ', which is made available under the terms of the SG FoodID Terms of Use:':
    '，按照 SG FoodID 使用条款提供：',
  '. The information is provided "as is" without warranty. EatHealthee is not endorsed by or affiliated with the Health Promotion Board.':
    '。资料按「现状」提供，不附带任何保证。EatHealthee 没有获得保健促进局的认可，也和它没有关联。',
  'Nutrition values for local dishes are taken unchanged from SG FoodID; the display names and serving buttons were added by us. Recipes and portions in Singapore and Malaysia may differ.':
    '本地菜的营养数值直接取自 SG FoodID，没有更改；显示名称和分量按钮是我们加上的。新加坡和马来西亚的做法和分量可能不同。',
  'Basic ingredient nutrition': '基本食材营养',
  'U.S. Department of Agriculture, FoodData Central (SR Legacy), public domain (CC0).':
    '美国农业部 FoodData Central（SR Legacy），公共领域（CC0）。',
  'How is my daily calorie target worked out?': '我的每日热量目标是怎么算出来的？',
  'The Mifflin–St Jeor equation gives your basal metabolism, an activity factor turns that into daily burn, and your goal and pace add or subtract from it, never going below a safety floor. See':
    'Mifflin–St Jeor 公式算出你的基础代谢，活动系数把它换算成每日消耗，再按你的目标和速度增减，但绝不低于安全下限。步骤请看',
  'for the steps; your own numbers are in Me → Daily nutrition targets.':
    '；你自己的数字在「我的 → 每日营养目标」。',
  'Why does my weight go up and down every day?': '为什么体重每天都会上下浮动？',
  'How accurate are AI photo estimates?': 'AI 拍照估算准吗？',
  'The AI first identifies each food. When it matches our database (Singapore SG FoodID, USDA), the database values are used; otherwise the AI estimates. Portions and hidden oil or sugar are hard to see in a photo, so check and adjust amounts before saving. Typing a short note before you snap (for example "half rice") helps.':
    'AI 会先认出每样食物。如果和我们的数据库（新加坡 SG FoodID、USDA）相符，就用数据库的数值；否则由 AI 估算。分量和看不见的油、糖很难从照片看出来，所以保存前请检查和调整分量。拍照前写个简短备注（例如「半碗饭」）会有帮助。',
  'When do target suggestions appear?': '什么时候会出现目标建议？',
  'From 14 days after you start a goal, if the last 3 weeks have enough complete days and weigh-ins, we estimate what you really burn from your intake and weight trend and suggest a new target. It only changes if you tap "Use suggestion".':
    '开始目标 14 天后，如果最近 3 周有足够的完整记录日和称重，我们会根据你的摄取量和体重趋势估算你真正的消耗，并建议新的目标。只有你按「采用建议」时才会改变。',
  'Can the app remind me to log?': '应用可以提醒我记录吗？',
  "Yes. In Me → Reminders, choose the times you want and tap Add to my calendar. The reminders go into your phone's own calendar, so you can change or remove them there.":
    '可以。在「我的 → 提醒」选好时间，按「加到我的日历」。提醒会加到你手机自己的日历里，之后可以在那里更改或删除。',
  'Is my data still there when numbers are hidden?': '隐藏数字后，我的数据还在吗？',
  'Yes. Hiding numbers only removes calories and weight from the screen. Your data is still saved, synced and exported as normal.':
    '还在。隐藏数字只是不在屏幕上显示热量和体重。你的数据照样保存、同步和导出。',
  'Where is my data stored? Will I lose it if I change phones?':
    '我的数据存在哪里？换手机会不见吗？',
  "With an account, your data syncs to it, so logging in on a new phone brings it back. Without an account, it stays only in this device's browser.":
    '有账号时，数据会同步到账号，在新手机登录就能找回。没有账号时，数据只在这部设备的浏览器里。',
  'How do I delete my data or account?': '怎样删除我的数据或账号？',

  // Welcome and account pages

  'Snap · Track · Be Healthier': '随手拍 · 轻松记 · 更健康',

  'Try it without an account': '免注册，先试用',
  'By continuing you agree to the': '继续即表示你同意',
  "Don't have an account?": '还没有账号？',

  Password: '密码',
  'Forgot password?': '忘记密码？',
  'Logging in…': '正在登录…',
  'Confirm your email': '确认你的电邮',
  'Confirmation email sent': '确认邮件已发送',
  'We sent a confirmation email to': '我们已发送确认邮件到',
  ". Open it and click the link, and you'll be logged in.": '。打开邮件并点击链接，就会自动登录。',
  "Didn't get it? Check your spam folder, or try again in a few minutes.":
    '没收到？请查看垃圾邮件，或过几分钟再试。',

  'Enter a valid email.': '请输入正确的电邮。',
  "The passwords don't match.": '两次输入的密码不一样。',
  'Signing up…': '正在注册…',

  'Reset password': '重设密码',
  "If this email is registered, you'll get a reset email. Click the link in it to set a new password.":
    '如果这个电邮已注册，你会收到一封重设邮件。点击里面的链接就能设定新密码。',
  'Your account email': '你的账号电邮',
  'Send reset link': '发送重设链接',
  'Back to log in': '返回登录',
  'Link expired': '链接已过期',
  'This reset link has been used or has expired. Please request a new one.':
    '这个重设链接已用过或已过期。请重新申请一个。',
  'Send a new reset link': '发送新的重设链接',
  'Set a new password': '设定新密码',
  'New password': '新密码',
  'Save new password': '保存新密码',
  'Loading your data…': '正在载入你的数据…',

  // Plan summary
  'How we calculate': '计算方式',
  'Lightly active': '轻度活跃',
  'Daily calories': '每日热量',

  'target {g} g': '目标 {g} g',
  '{n} complete': '{n} 天完整',
  '{n} of {total} days on track': '{total} 天中 {n} 天达标',
  'no food logged': '没有饮食记录',
  'needs 2 weigh-ins': '需要 2 次体重记录',
  'Less rice': '少饭',
  'No sugar': '无糖',
  'Ate half': '吃了一半',
  'Less oil': '少油',
  'Extra egg': '加蛋',
  ', complete day': '，完整记录日',
  ', logged': '，已记录',
  'Tea time': '下午茶',
  Supper: '宵夜',
  Drink: '饮料',
  Snack: '点心',
  Fruit: '水果',
  'Choose from album': '从相册选择',
  Sodium: '钠',

  "Enter the email you signed up with and we'll send you a reset link.":
    '输入你注册时用的电邮，我们会发送重设链接给你。',
  Undo: '撤销',
  'Do any of these apply?': '你有以下情况吗？',
  'How fast do you want to go?': '想用多快的速度达成目标？',
  'Your plan': '你的计划',
  'Count work and exercise together': '把工作和运动一起算进去',
  'A slower pace is easier to keep up and helps keep muscle':
    '慢一点比较容易坚持，也有助于保留肌肉',
  "Optional. Only used to show progress; it doesn't change your daily calories":
    '选填。只用来显示进度，不会改变你每日的热量',

  'Check your logs': '检查你的记录',
  '{day}: did you eat less than usual?': '{day}：你吃得比平常少吗？',
  'You logged much less than usual that day.': '那天的记录比平常少很多。',
  'You logged {kcal} kcal, much less than usual.': '那天记录了 {kcal} kcal，比平常少很多。',
  'If some food is missing, we leave the day out so your target stays right.':
    '如果有食物漏记，那天就不会计算在内，这样目标才准确。',
  'Got it. That day is left out of target checks.': '好的，检查目标时不会算入那天。',
  'Got it. That day counts as fully logged.': '好的，那天算作完整记录。',
  'I forgot some food': '我漏记了一些',
  'I ate less': '我确实吃得少',
  'Trend weight is an exponentially weighted moving average of your daily weigh-ins (α = 0.1). With enough data (at least 80% of days fully logged and at least 10 weigh-ins in 3 weeks), we estimate what you really burn from your average intake and trend change, and suggest a change of at most ±150 kcal at a time. You decide whether to accept it.':
    '趋势体重是你每日称重的指数加权移动平均（α = 0.1）。数据足够时（3 周内至少 80% 的日子完整记录，并至少称重 10 次），我们会根据你的平均摄取量和趋势变化，估算你真正的消耗，每次最多建议调整 ±150 kcal。要不要接受由你决定。',
  'What is a "complete day"? Do I need to do anything?': '什么是「完整记录日」？我需要做什么吗？',
  'No. Once a day is over, it counts as complete if you logged food that day. If a day has much less than you usually eat (under half), the app asks whether you ate less or forgot some food. Days with forgotten food are left out of target checks, so half-logged days do not pull your target down.':
    '不需要。一天过去后，只要那天有饮食记录，就会自动算作完整记录日。如果某天记录的比你平常吃的少很多（不到一半），应用会问你是真的吃少了，还是漏记了一些食物。漏记的日子不会用来检查目标，所以只记了一半的日子不会把你的目标拉低。',
  '✓ = a fully logged day. Averages only count days with food logged. Calories and nutrients are estimates and not medical advice.':
    '✓ = 完整记录的日子。平均值只计算有记录饮食的日子。热量和营养数据都是估算值，不是医疗意见。',
  '{n} days in a row': '连续 {n} 天',
  'Your data is in your account (servers in Singapore) and on this device. Only you can see it.':
    '你的数据在你的账号（服务器在新加坡）和这部设备上。只有你能看到。',
  "Your data is only on this device. Sign up so you don't lose it if you change phones.":
    '你的数据只在这部设备上。注册账号，换手机时就不会丢失。',
  'Delete data': '删除数据',
  "Removes your account, login and all your data. This can't be undone.":
    '删除你的账号、登录资料和所有数据，无法恢复。',
  'Removes everything saved on this device, and you start over.':
    '删除这部设备上保存的所有内容，然后重新开始。',
  'Removes your food and weight logs. Your account, profile and plan stay.':
    '删除你的饮食和体重记录。账号、个人资料和计划会保留。',
  'Change picture': '更换头像',
  Photo: '照片',
  'Take a photo': '拍一张照片',
  'Remove photo': '移除照片',
  'Use my initial': '使用名字首字母',
  'Move and zoom': '移动和缩放',
  Done: '完成',
  Zoom: '缩放',
  'Drag to move, pinch or slide to zoom': '拖动可以移动，双指捏合或拉动滑杆可以缩放',
  "You've used today's 50 AI snaps. They reset tomorrow; you can add food manually for now.":
    '你今天的 50 次 AI 拍照已经用完了，明天会重置。现在可以先手动添加食物。',
  'Too many photos in a minute. Please wait a minute and try again.':
    '一分钟内拍太多张了。请等一分钟再试。',
  "AI snaps have reached today's limit for everyone. They're back tomorrow; you can add food manually for now.":
    '今天全站的 AI 拍照次数已经用完了，明天会恢复。现在可以先手动添加食物。',
  'AI snaps are free but need an account (up to 50 a day).':
    'AI 拍照识别免费，但需要账号（每天最多 50 次）。',
  'We worked it out from your food and weight logs.': '这是根据你的饮食和体重记录算出来的。',
  'Your logs already give a better suggestion than the formula.':
    '你的记录已经能给出比公式更准的建议。',
  'Switch camera': '切换镜头',
  "We couldn't analyze your photo right now. Please try again or add your food manually.":
    '目前无法分析你的照片。请稍后重试，或手动添加食物。',
  'Added {n} items to {where}': '已添加 {n} 项到{where}',
  'Analyzing Photo': '正在分析照片',
  'Food result': '识别结果',
  'Added to {where}': '已添加到{where}',
  'AI is currently busy': 'AI 服务暂时繁忙',
  'No connection': '没有网络连接',
  "The photo wasn't analyzed": '照片分析失败',
  'Add Manually': '手动添加',
  'about {g} g': '约 {g} g',
  'Left out': '不计入',
  '{n} bowl': '{n} 碗',
  '{n} bowls': '{n} 碗',
  '{n} plate': '{n} 盘',
  '{n} plates': '{n} 盘',
  '{n} cup': '{n} 杯',
  '{n} cups': '{n} 杯',
  '{n} glass': '{n} 杯',
  '{n} glasses': '{n} 杯',
  '{n} slice': '{n} 片',
  '{n} slices': '{n} 片',
  '{n} stick': '{n} 串',
  '{n} sticks': '{n} 串',
  '{n} spoon': '{n} 汤匙',
  '{n} spoons': '{n} 汤匙',
  '{n} serving': '{n} 份',
  '{n} servings': '{n} 份',
  '{n} piece': '{n} 块',
  '{n} pieces': '{n} 块',
  Less: '少',
  More: '多',
  Normal: '刚好',
  'Enter exact grams': '输入准确克数',
  "Didn't eat this": '没吃这个',
  'Amount of {name}': '{name}的份量',
  'Total calories': '总热量',
  'Detecting food items...': '正在检测食物...',
  'Identifying ingredients...': '正在识别食材...',
  'Estimating portions...': '正在估算分量...',
  'Calculating nutrition...': '正在计算营养信息...',
  'Taking a little longer than expected': '这次分析需要久一点',
  'Identifying your food': '正在识别食物',
  'Your photo is still being processed. Thanks for your patience.': '照片还在分析中，请再等一下。',
  'Our AI is identifying food and estimating its nutritional information.':
    'AI 正在识别食物并估算营养信息。',
  'I already have an account': '我已有账号',
  'Welcome back': '欢迎回来',
  'Log in to continue': '登录后继续使用',
  'Create account': '创建账号',
  'Join EatHealthee today': '从今天开始，记录你的每一餐',
  'Already have an account?': '已有账号？',
  'Name (optional)': '名字（选填）',

  'Way to the goal weight': '目标体重进度',
  'Estimated goal date': '预计达标日期',
  'Your latest weigh-in is at your goal weight.': '你最近一次称重已经达到目标体重。',
  'At the pace of your last 4 weeks the goal is not getting closer, so there is no date yet.':
    '从最近 4 周来看，体重还没有更接近目标，所以暂时无法估算日期。',
  'An estimate from your weigh-ins of the last 4 weeks. It moves with every new weigh-in.':
    '根据你最近 4 周的体重估算，每次称重后都会更新。',
  'Log weight': '记录体重',
  'Waist must be 40–250 cm.': '腰围必须是 40–250 cm。',
  'Your body has changed': '你的身体有了变化',
  DELETE: '删除',
  'AI photo estimate': 'AI 照片估算',
  'lab analysis': '实验室分析',
  calculated: '推算',
  sample: '示例',
  Exit: '退出',
  'Sample account: invented data': '示例账号：数据都是虚构的',
  'Look at the sample account': '查看示例账号',
  'Shows the app filled with invented records in this tab. Your own records are not touched.':
    '在这个标签页里用虚构的记录展示整个应用，不会动到你自己的记录。',
  Face: '脸',
  'Skin colour': '肤色',
  'Face shape': '脸型',
  Nose: '鼻子',
  Hair: '头发',
  'Hair colour': '发色',
  Hairstyle: '发型',
  'Headscarf & hats': '头巾和帽子',
  Colour: '颜色',
  Eyes: '眼睛',
  Eyebrows: '眉毛',
  Mouth: '嘴巴',
  Glasses: '眼镜',
  Beard: '胡子',
  Earrings: '耳环',
  Clothes: '衣服',
  Background: '背景',
  'Make your avatar': '自己捏头像',
  'Change your avatar': '修改我的头像',
  'Your avatar': '你的头像',
  Random: '随机',
  Parts: '部位',
  'Take it off': '拿掉',
  'Or pick one': '或选一个现成的',
  'Skin, hair, eyes, glasses, headscarf, clothes': '肤色、发型、眼睛、眼镜、头巾、衣服',
  'The app was updated': '应用已更新',
  'Refresh the page to see the avatars.': '刷新页面，就能看到头像。',
  'The avatars appear once you are online again.': '恢复网络后，就能看到头像。',
  Refresh: '刷新',
  Avatars: '头像',
  'Drawings: "Jonna" by DiceBear, public domain (CC0). Drawn with DiceBear, © Florian Körner, MIT licence.':
    '图案：DiceBear 的「Jonna」，公共领域（CC0）。绘制程序：DiceBear，© Florian Körner，MIT 授权。',

  // Settings, targets, Progress and the weight card after the written plan of 2026-12-30
  'Enter 1 to {max} g.': '请输入 1 到 {max} g。',
  'Targets saved': '目标已保存',
  'Adjust targets': '调整营养目标',
  'Enter {min} to {max} kcal. {min} is your safety floor.':
    '请输入 {min} 到 {max} kcal。{min} 是你的安全下限。',
  'Enter {min} to {max} ml.': '请输入 {min} 到 {max} ml。',
  'Protein, carbs and fat add up to {sum} kcal, {n} kcal more than your calories.':
    '蛋白质、碳水和脂肪加起来是 {sum} kcal，比每日热量多 {n} kcal。',
  'Protein, carbs and fat add up to {sum} kcal, {n} kcal less than your calories.':
    '蛋白质、碳水和脂肪加起来是 {sum} kcal，比每日热量少 {n} kcal。',
  'Set carbs to {n} g so they match': '把碳水改成 {n} g，让两边一致',
  'You have a kidney condition: check the protein amount with your doctor.':
    '你有肾脏问题，蛋白质的分量请先问过医生。',
  'The new targets start today; earlier days keep theirs.': '新目标从今天开始，之前的日子不变。',
  'Leave water empty to use the guide for your weight.': '喝水留空，就会按你的体重给建议。',
  'Daily water goal': '每日饮水目标',
  'L a day': '升 / 天',
  'About {n} mugs of 250 ml.': '大约 {n} 杯（每杯 250 ml）。',
  'Set by you.': '由你自己设定。',
  'A guide for your weight and activity.': '根据你的体重和活动量建议。',
  'Update weight': '更新体重',

  'Last recorded: {kg} kg, {date}': '上次记录：{kg} kg，{date}',
  'Weighed today': '今天已称重',
  'Weight recorded': '已记录体重',
  'Weight on {date}': '{date}的体重',
  'No record this day': '这天没有记录',
  "Add this day's weight": '补记这天的体重',
  '7 days to {date}': '到{date}的 7 天',
  'No change': '没有变化',
  'since {date}': '与{date}相比',
  'Last 7 days': '最近 7 天',
  '30 days': '30 天',
  All: '全部',
  Eaten: '已吃',
  'Not enough data yet': '数据还不够',
  'The date appears after 4 weigh-ins over 2 weeks, from your own pace.':
    '两周内称重满 4 次后，会按你自己的速度算出日期。',
  'Goal {kg} kg': '目标 {kg} kg',
  'Weight in the last 7 days': '最近 7 天的体重',
  'My goals': '我的目标',
  'About EatHealthee': '关于 EatHealthee',
  'My plan': '我的计划',
  '{n} kcal': '{n} kcal',
  Preferences: '偏好设置',
  'Hiding calories and weight helps if the numbers stress you out, or someone can see your screen. Your records are kept.':
    '如果数字让你有压力，或不想让旁边的人看到，可以隐藏热量和体重。记录都会保留。',
  System: '跟随系统',
  'Update daily target?': '要更新每日目标吗？',
  'Update target': '更新目标',
  'Delete all logs?': '要删除所有记录吗？',
  'Delete account?': '要删除账号吗？',
  '{n} food log': '{n} 条饮食记录',
  '{n} food logs': '{n} 条饮食记录',
  '{n} weigh-in': '{n} 条体重记录',
  '{n} weigh-ins': '{n} 条体重记录',
  ' and ': '和 ',
  'all food and weight logs': '所有饮食和体重记录',
  'Download your data first': '先下载你的数据',
  'if you want a copy.': '，可以留一份。',
  'your account': '你的账号',
  "This will permanently delete {what} from your account and this device. This can't be undone. Your profile and plan stay.":
    '会从你的账号和这部设备永久删除 {what}，删除后无法恢复。个人资料和计划会保留。',
  "This will permanently delete {what} from this device. This can't be undone. Your profile and plan stay.":
    '会从这部设备永久删除 {what}，删除后无法恢复。个人资料和计划会保留。',
  "This will permanently delete {what}, your profile and your plan. This can't be undone, and you start again from the welcome page.":
    '会永久删除 {what}、个人资料和计划，删除后无法恢复，并会从欢迎页重新开始。',
  "This will permanently delete {what} with all logs, your plan and your settings. This can't be undone.":
    '会永久删除 {what}，包括所有记录、计划和设置，删除后无法恢复。',
  'Log out of your account?': '要退出账号吗？',
  'Log food on {n} days to see your average': '记录 {n} 天，就能看到平均热量',
  'Log food on {n} more days to see your average': '再记录 {n} 天，就能看到平均热量',
  'Log food on {n} more day to see your average': '再记录 {n} 天，就能看到平均热量',
  'No food logged this week yet': '本周还没有记录饮食',
  'No food logged in this period': '这段时间没有记录饮食',
  'No weigh-ins this week yet': '本周还没有记录体重',
  'From {n} day with food logged; today counts once it is over.':
    '来自 {n} 天的饮食记录，今天结束后才会算进来。',
  "Log today's food": '记录今天的饮食',
  'Log your first weight to see how it changes': '记录第一次体重，开始看变化',
  'Weight progress': '体重进度',
  'Each bar is the daily average of one week.': '每一条代表一周的每日平均。',
  'Each bar is the daily average of {n} weeks.': '每一条代表 {n} 周的每日平均。',
  'Helps to keep muscle and to recover.': '帮助维持肌肉和恢复体力。',
  'The main source of energy.': '身体主要的能量来源。',
  'Needed for hormones and to take in vitamins.': '制造激素和吸收维生素都需要它。',

  "You've chosen to hide numbers. This page still shows them because it is about your targets; go back if you'd rather not see them.":
    '你选择了隐藏数字，但这一页专门讲你的目标，所以仍会显示。不想看的话，可以返回上一页。',
  'Set by you on {date}.': '你在 {date} 自己设定。',

  Activity: '活动量',
  'Daily nutrients': '每日营养素目标',
  'Recommended target': '建议目标',
  'You set these numbers yourself. This shows what the app would recommend now.':
    '目前的数字由你自己设定。这里是应用现在给你的建议。',
  'How this is calculated': '这些目标是怎么计算的？',
  'You typed in these numbers. The details show what the app works out for you.':
    '目前的数字由你自己输入。详情里可以看到应用为你计算的结果。',
  'Your targets are estimated from your body details, activity level and goal.':
    '这些目标是根据你的身体资料、活动量和目标估算出来的。',
  'View calculation details': '查看计算详情',
  'Set by you': '自己设定',
  'Calculation details': '计算详情',
  'You set your calories yourself.': '每日热量由你自己设定。',
  Nutrients: '营养素',

  // Changing the target weight where it is shown
  'Change target weight': '更改目标体重',
  'Save target weight': '保存目标体重',
  'Remove target weight': '移除目标体重',
  'Target weight removed': '目标体重已移除',
  'Your weight now: {kg} kg.': '你现在的体重：{kg} kg。',
  "Only used to show your progress; it doesn't change your daily calories.":
    '只用来显示进度，不会改变你的每日热量。',
  'Your own amount': '你自己填的量',
  'This password has appeared in a data leak elsewhere, so it is easy to guess. Please choose another one.':
    '这个密码曾在别的网站外泄，很容易被猜到，请换一个。',
  'a lowercase letter': '小写字母',
  'a capital letter': '大写字母',
  'a number': '数字',
  'a symbol such as ! or ?': '符号，例如 ! 或 ?',
  'The password also needs: {list}.': '密码还需要包含：{list}。',
  ', ': '、',
  'The password needs at least {n} characters.': '密码至少要 {n} 个字符。',
  'This password is too easy to guess. Please try a longer one.':
    '这个密码太容易被猜到，请用长一点的。',
  'A password can have at most 72 characters.': '密码最多 72 个字符。',
  'Too many tries. Please wait a few minutes, then try again.': '尝试太多次了，请等几分钟再试。',
  'Your login has expired. Please log out, log in again, and then try once more.':
    '登录已过期。请先退出，重新登录后再试一次。',
  'Confirm new password': '确认新密码',
  'Current password': '现在的密码',
  'Your current password is not right.': '现在的密码不对。',
  'Your target weight does not fit this goal, so it is removed when you save. You can set a new one on the Me page.':
    '原来的目标体重不适合这个目标，保存时会移除。你可以在「我的」页面重新设置。',
  'Weight used: {kg} kg.': '使用的体重：{kg} kg。',
  'Password updated. Your other devices are logged out.': '密码已更新，其他设备已退出登录。',
  'Saving logs you out on your other devices.': '保存后，其他设备会退出登录。',
  'Saving…': '正在保存…',
  'Your account': '你的账号',
  'Your email and password log you in. Your name is optional.':
    '电邮和密码用来登录，名字可以不填。',
  'Your nutrition data': '你的营养数据',
  'Used to work out your targets and show your progress. Never sold.':
    '用来计算目标和显示进度，绝不出售。',
  'Food photos': '食物照片',
  'Analysed by Google Gemini, or Cloudflare as a backup. Not kept on our server.':
    '由 Google Gemini 分析，备用是 Cloudflare。我们的服务器不会保存。',
  Security: '安全',
  'Encrypted in transit. Only your account can open your records.':
    '传送时加密，只有你的账号能打开你的记录。',
  'Privacy at a glance': '隐私重点',
  'On this page': '本页内容',
  'How EatHealthee handles your data, in plain words.':
    '用简单的话说明 EatHealthee 怎样处理你的数据。',
  'The rules for using EatHealthee, in plain words.': '用简单的话说明使用 EatHealthee 的规则。',
  'Terms of Service': '服务条款',
  'Before we start': '开始之前',
  'What is your goal?': '你的目标是什么？',
  'What is your sex?': '你的性别是？',
  'When is your birth date?': '你的出生日期是？',
  'What is your height?': '你的身高是多少？',
  'What is your current weight?': '你现在的体重是多少？',
  'What is your target weight?': '你的目标体重是多少？',
  'Your plan is ready!': '你的计划已经准备好了！',
  'A few short questions, about a minute.': '回答几个简单的问题，大约一分钟。',
  'Only for the calorie estimate': '只用来估算热量',
  'Only used to keep your plan safe': '只用来确保计划对你是安全的',
  "I'm 18 or older": '我已年满 18 岁',
  'I agree that EatHealthee uses and stores the body and health details I give, to work out my plan':
    '我同意 EatHealthee 使用并保存我提供的身体和健康资料，用来计算我的计划',
  'I agree to the': '我同意',
  'You are {n} years old': '你 {n} 岁',
  'e.g. {x}': '例如 {x}',
  "Based on your answers, here's your daily calorie target.":
    '根据你的资料，这是你的每日热量目标。',
  'per day': '每天',
  'Eat better, live healthier.': '好好吃饭，健康生活。',
  'Continue with Google': '用 Google 账号继续',
  'Confirm password': '确认密码',
  'Prefer not to say': '不想透露',
  Sex: '性别',
  'Moderately active': '中等活跃',
  'Only for the calorie estimate. If you prefer not to say, we use the average of the male and female formulas.':
    '只用来估算热量。如果不想透露，我们会用男性和女性公式的平均值。',
  'Information we collect': '我们收集的资料',
  'Account: your email, a scrambled form of your password that nobody can read, and your name if you give one. If you log in with Google, we receive your name and email from Google.':
    '账号：你的电邮、加密处理过的密码（没有人能看到原文），以及你选择填写的名字。如果用 Google 登录，我们会从 Google 收到你的名字和电邮。',
  'Profile: sex, date of birth, height, weight, goal, target weight, pace and activity level, plus a waist size and a profile picture if you add them.':
    '个人资料：性别、出生日期、身高、体重、目标、目标体重、速度和活动量，以及你选择添加的腰围和头像。',
  'Health answers: pregnancy or breastfeeding, eating disorders and kidney disease.':
    '健康问题的回答：怀孕或哺乳、饮食失调、肾脏疾病。',
  'Logs: the food you record, its amounts and nutrients, and your weigh-ins.':
    '记录：你记录的食物、分量和营养，以及体重。',
  'Use of AI photos: how many photos your account analyses in a day.':
    'AI 拍照的使用情况：你的账号每天分析了多少张照片。',
  'Our providers may also note technical details, such as your IP address and browser, to keep the service secure.':
    '为了保障服务安全，我们的服务商也可能记录技术信息，例如 IP 地址和浏览器。',
  'To work out your calorie, nutrient and water targets.': '计算你的热量、营养素和喝水目标。',
  'To show your logs, progress and tips.': '显示你的记录、进度和提示。',
  'To save your data and sync it between your devices.': '保存你的数据，并在你的设备之间同步。',
  'To keep the service safe and share the free photo quota fairly.':
    '保障服务安全，并公平分配免费的拍照次数。',
  "We do not sell your data or show advertising. Health details are sensitive personal data under Malaysia's Personal Data Protection Act 2010 (PDPA), so we use them only with your explicit consent.":
    '我们不出售你的数据，也不显示广告。根据马来西亚《2010 年个人数据保护法令》（PDPA），健康资料属于敏感个人资料，所以只有在你明确同意后才会使用。',
  'AI photo analysis': 'AI 照片分析',
  'Nothing is sent until you take or choose a photo and agree. The photo is made smaller on your device, which also removes its location, and passes through our server to Google Gemini, or to Cloudflare Workers AI as a backup, together with any note you type.':
    '你拍照或选择照片并同意之前，不会送出任何内容。照片会先在你的设备上缩小，同时去除位置信息，再经过我们的服务器送到 Google Gemini；忙碌时改用 Cloudflare Workers AI。你输入的备注也会一起送出。',
  'The photo is not kept, by our server or in your food log. We save the food entries you confirm.':
    '照片不会保存在我们的服务器，也不会留在你的饮食记录里。我们会保存你确认的食物记录。',
  "We use Google's free service. Its terms allow Google to use uploads to improve its products, and people at Google may review them. Please keep faces and personal details out of the photo.":
    '我们使用 Google 的免费服务。它的条款允许 Google 用上传内容改进产品，Google 的人员也可能查看。请不要拍到人脸或个人资料。',
  'Who we share it with': '我们和谁分享',
  'Only the companies that run the service for us:': '只有帮我们运行服务的公司：',
  'Supabase: login and database.': 'Supabase：登录和数据库。',
  'Google Gemini: photo analysis, and Google login if you choose it.':
    'Google Gemini：照片分析；如果你选择，也用 Google 登录。',
  'Cloudflare: delivers this site, backup photo analysis, and Turnstile, which looks at technical details of your browser to tell people from robots.':
    'Cloudflare：提供本网站和备用的照片分析，以及 Turnstile。Turnstile 会查看浏览器的技术信息，分辨是真人还是机器人。',
  'We may also have to share data when the law requires it.':
    '法律要求时，我们也可能必须提供数据。',
  'Storage and security': '保存和安全',
  'With an account, your data is kept in our database in Singapore and in a copy on your device, so the app works offline. It travels over an encrypted connection, and access rules let each account read and change only its own records.':
    '有账号时，你的数据保存在新加坡的数据库，你的设备上也有一份，所以离线也能使用。数据通过加密连接传送，访问规则让每个账号只能读取和修改自己的记录。',
  'Without an account, your data stays in this browser. Clearing the browser or changing devices removes it.':
    '没有账号时，数据只留在这个浏览器里。清除浏览器数据或更换设备就会失去。',
  'No system is perfectly secure, so please use a password you use nowhere else.':
    '没有任何系统是绝对安全的，请使用一个没有在别处用过的密码。',
  'Transfers outside Malaysia': '传送到马来西亚以外',
  'Your account data is stored in Singapore. Google and Cloudflare may process data in other countries. By using an account or AI photos you agree to these transfers.':
    '你的账号数据保存在新加坡。Google 和 Cloudflare 可能在其他国家处理数据。使用账号或 AI 拍照，表示你同意这些传送。',
  'How long we keep it': '保存多久',
  'We keep your data while you have an account. When you delete your logs or your account, they are removed from our database straight away and cannot be recovered.':
    '你有账号期间，我们会保存你的数据。你删除记录或账号时，数据会立刻从我们的数据库移除，无法恢复。',
  'See and correct your data on the Me page.': '在「我的」页面查看和更正你的数据。',
  'Download a report of your logs under Me > Privacy & data.':
    '在「我的 > 隐私与数据」下载你的记录报告。',
  'Delete your logs or your whole account under Me > Privacy & data.':
    '在「我的 > 隐私与数据」删除记录或整个账号。',
  'Withdraw your consent at any time by deleting your account.': '随时删除账号，撤回你的同意。',
  'Cookies and browser storage': 'Cookie 和浏览器存储',
  "We use no advertising or tracking cookies. The app uses your browser's storage to keep you logged in and to remember your data, language and appearance. Cloudflare may set cookies that are needed for security.":
    '我们不使用广告或追踪 cookie。应用会用浏览器的存储空间保持登录，并记住你的数据、语言和外观。Cloudflare 可能会设置安全所需的 cookie。',
  Age: '年龄',
  'EatHealthee is only for people aged 18 or over. We do not knowingly collect data from anyone younger.':
    'EatHealthee 只供 18 岁或以上的人使用。我们不会在知情的情况下收集未满 18 岁者的数据。',
  'Changes to this policy': '政策更改',
  'We change the date at the top whenever this policy changes, and tell you in the app if the change is important.':
    '政策有更改时，我们会更新页面上方的日期；如果是重要的更改，会在应用里告诉你。',
  'Accepting these terms': '接受条款',
  'By creating an account or using EatHealthee you agree to these terms and to the Privacy Policy. If you do not agree, please do not use the service.':
    '创建账号或使用 EatHealthee，表示你同意这些条款和隐私政策。如果不同意，请不要使用本服务。',
  'Who can use it': '谁可以使用',
  'You must be 18 or older.': '你必须年满 18 岁。',
  'Give a correct email, keep your password to yourself, and change it if you think someone else knows it. You are responsible for what is done with your account, unless it was used without your permission through no fault of yours.':
    '请填写正确的电邮，不要把密码告诉别人；如果觉得别人知道了，请立刻更改。你要为自己账号里的操作负责，除非账号在你没有过失的情况下被别人擅自使用。',
  'The service': '服务内容',
  'EatHealthee helps you log food and weight and gives estimated calorie, nutrient and water targets. It is free. AI photo analysis has a daily limit.':
    'EatHealthee 帮你记录食物和体重，并提供热量、营养素和喝水目标的估算。服务免费，AI 照片分析每天有次数限制。',
  'AI results are estimates': 'AI 结果是估算',
  'AI can mistake a food, its amount or its calories, and can miss ingredients. Check every result before you save it. Never rely on it to find allergens.':
    'AI 可能认错食物、分量或热量，也可能漏掉材料。保存之前请检查每个结果。不要靠它来判断有没有过敏原。',
  'Not medical advice': '不是医疗建议',
  'EatHealthee is not a medical device and does not diagnose or treat anything. Talk to a doctor or dietitian before you change your diet if you are pregnant or breastfeeding, have a medical condition, take medicine that affects weight or blood sugar, or have had an eating disorder.':
    'EatHealthee 不是医疗器材，不提供诊断或治疗。如果你怀孕或哺乳、有疾病、服用影响体重或血糖的药物，或曾有饮食失调，改变饮食前请先咨询医生或营养师。',
  'Fair use': '正当使用',
  'Please do not:': '请不要：',
  'break the law or harm other people with the service;': '用本服务做违法或伤害别人的事；',
  'try to get into other accounts, or get around limits or security checks;':
    '试图进入别人的账号，或绕过限制和安全检查；',
  'use robots to create accounts or send photos in bulk;': '用机器人大量创建账号或送出照片；',
  'upload photos you have no right to use.': '上传你无权使用的照片。',
  'Our content': '我们的内容',
  "The app's design, name, logo and code belong to EatHealthee. Food data belongs to its sources, listed under Data sources. You may use the app for yourself, but not copy or resell it.":
    '应用的设计、名称、logo 和程序属于 EatHealthee。食物数据属于各自的来源，列在「数据来源」。你可以自己使用本应用，但不能复制或转售。',
  'Your content': '你的内容',
  'Your logs and photos remain yours. You let us process them only to run the service for you, as the Privacy Policy explains.':
    '你的记录和照片仍然属于你。你只允许我们为了向你提供服务而处理它们，详情见隐私政策。',
  Availability: '服务可用性',
  'We try to keep the service running and your data safe, but it may be interrupted, changed or ended. If we plan to end it, we will tell you in the app first where we can, so you can download your data.':
    '我们会尽力保持服务运行和数据安全，但服务可能会中断、更改或结束。如果计划结束服务，我们会尽可能先在应用里通知你，让你有时间下载数据。',
  'Ending your use': '停止使用',
  'You can stop at any time and delete your account under Me > Privacy & data. We may limit or close an account that breaks these terms.':
    '你可以随时停止使用，并在「我的 > 隐私与数据」删除账号。如果账号违反这些条款，我们可能会限制或关闭它。',
  'Our responsibility': '我们的责任',
  'The targets are estimates, and we do not promise a particular result. As far as the law allows, we are not responsible for losses that come from relying on an estimate without checking it, or from interruptions we could not reasonably prevent.':
    '各项目标都是估算，我们不保证一定的效果。在法律允许的范围内，因没有核对就依赖估算，或因我们无法合理避免的中断而造成的损失，我们不承担责任。',
  'Nothing here takes away rights you have under the Consumer Protection Act 1999 or other laws, or limits responsibility that the law does not allow us to limit.':
    '这些条款不会减少你在《1999 年消费者保护法令》或其他法律下的权利，也不会限制法律不允许我们限制的责任。',
  'Changes to these terms': '条款更改',
  'We change the date at the top whenever these terms change, and tell you in the app if the change is important.':
    '条款有更改时，我们会更新页面上方的日期；如果是重要的更改，会在应用里告诉你。',
  Law: '适用法律',
  'These terms follow the laws of Malaysia, and its courts deal with any dispute.':
    '这些条款受马来西亚法律管辖，争议由马来西亚法院处理。',
  'Help & support': '帮助与支持',
  'Weight chart': '体重图表',
  '{v1}: {v2} kg': '{v1}：{v2} kg',
  'No breakfast logged yet': '还没有记录早餐',
  'No lunch logged yet': '还没有记录午餐',
  'No dinner logged yet': '还没有记录晚餐',
  'No snacks logged yet': '还没有记录零食',
  'You set your present target yourself. It only changes if you choose the new one.':
    '目前的目标是你自己设定的。选择新目标才会改变。',
  'Your new answers give another daily target.': '按新资料计算，每日目标会不同。',
  'Keep my target': '保留我的目标',
  Snacks: '零食',
  'Water, salt, portion size, digestion and hormonal cycles can move your weight 1–2 kg in a day. Look at the change over weeks on Progress, not at a single day.':
    '水分、盐分、食量、消化和生理周期，都可能让体重在一天内相差 1–2 kg。请在「进度」看几个星期的变化，不用在意某一天的数字。',
  'Delete single food or weight entries on the Today page and in Me → Weight log. To delete all your logs, go to Me → Privacy & data. Your whole account can be deleted there too. Account deletion cannot be undone, so export a backup first.':
    '单条的饮食记录可以在「今天」删除，体重记录在「我的 → 体重记录」删除。要删除全部记录，请到「我的 → 隐私与数据」，整个账号也可以在那里删除。删除账号后无法恢复，请先导出备份。',
  'Food logging': '记录饮食',
  'Targets and weight': '目标和体重',
  'Account and data': '账号和数据',
  Gentle: '温和',
  Moderate: '适中',
  Faster: '较快',
  Fastest: '最快',
  'Saved. Your own target stays as it is.': '已保存。你自己设定的目标没有改变。',
  'Your daily calorie target is worked out from these answers.':
    '每日热量目标是根据这些资料计算的。',
  'About {kg} kg a week ({r}% of your weight).': '每周大约 {kg} kg（体重的 {r}%）。',
  '{r}% of your weight a week.': '每周体重的 {r}%。',
  'Recommended for most people.': '适合大多数人。',
  'Health conditions (optional)': '健康状况（选填）',
  'Some conditions need a different calorie or protein target, so we ask only for that. Your answers are kept with your own records, and only you can see them.':
    '有些健康状况需要不同的热量或蛋白质目标，所以才会问。答案和你的记录存放在一起，只有你看得到。',
  'Read more': '更多说明',
  'Version {v}': '版本 {v}',
  'Edit goals': '编辑目标',
  'Support & legal': '支持与条款',
  'No change since {date}': '从{date}到现在没有变化',
  '{change} kg since {date}': '与{date}相比 {change} kg',
  'All weigh-ins': '全部体重记录',
  'Calorie trends': '热量趋势',
  'Daily average': '每日平均',
  'Average of the {n} days with food logged; today counts once it is over.':
    '平均值来自有记录饮食的 {n} 天；今天过完才计入。',
  'Nutrition balance': '营养均衡',
  'Within target': '在目标内',
  'More than 10% under target': '低于目标超过 10%',
  'More than 10% over target': '高于目标超过 10%',
  'Choose the year': '选择年份',
  '{n} kg lost': '已减 {n} kg',
  '{n} kg gained': '已增 {n} kg',
  '{n} kcal above target': '比目标高 {n} kcal',
  '{n} kcal below target': '比目标低 {n} kcal',
  'exactly your target': '刚好等于目标',
};
