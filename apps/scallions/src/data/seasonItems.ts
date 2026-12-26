export type SeasonCategory =
  | 'fruit'
  | 'vegetable'
  | 'sport'
  | 'holiday'
  | 'civic'
  | 'zodiac'
  | 'moon'
  | 'eclipse'
  | 'other'

export interface SeasonItem {
  id: string
  name: string
  category: SeasonCategory
  year?: number | null
  endYear?: number | null
  leadInDays?: number | null
  startMonth: number
  startDay: number
  endMonth: number
  endDay: number
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export const seasonItems: SeasonItem[] = [
  // Fruits (California Harvest)
  { id: 'apples', name: 'Apples', category: 'fruit', startMonth: 8, startDay: 15, endMonth: 11, endDay: 30 },
  { id: 'apricots', name: 'Apricots', category: 'fruit', startMonth: 5, startDay: 10, endMonth: 7, endDay: 15 },
  { id: 'blackberries', name: 'Blackberries', category: 'fruit', startMonth: 6, startDay: 15, endMonth: 10, endDay: 15 },
  { id: 'blueberries', name: 'Blueberries', category: 'fruit', startMonth: 5, startDay: 15, endMonth: 8, endDay: 31 },
  { id: 'cantaloupe', name: 'Cantaloupe', category: 'fruit', startMonth: 6, startDay: 15, endMonth: 10, endDay: 15 },
  { id: 'cherries', name: 'Cherries', category: 'fruit', startMonth: 5, startDay: 1, endMonth: 6, endDay: 30 },
  { id: 'figs', name: 'Figs', category: 'fruit', startMonth: 6, startDay: 1, endMonth: 10, endDay: 31 },
  { id: 'grapefruit', name: 'Grapefruit', category: 'fruit', startMonth: 1, startDay: 1, endMonth: 6, endDay: 15 },
  { id: 'grapes', name: 'Grapes', category: 'fruit', startMonth: 8, startDay: 1, endMonth: 11, endDay: 15 },
  { id: 'mandarins-tangerines', name: 'Mandarins & Tangerines', category: 'fruit', startMonth: 11, startDay: 15, endMonth: 4, endDay: 15 },
  { id: 'meyer-lemons', name: 'Meyer Lemons', category: 'fruit', startMonth: 11, startDay: 15, endMonth: 5, endDay: 1 },
  { id: 'navel-oranges', name: 'Navel Oranges', category: 'fruit', startMonth: 11, startDay: 1, endMonth: 5, endDay: 15 },
  { id: 'nectarines', name: 'Nectarines', category: 'fruit', startMonth: 6, startDay: 1, endMonth: 9, endDay: 20 },
  { id: 'peaches', name: 'Peaches', category: 'fruit', startMonth: 6, startDay: 1, endMonth: 9, endDay: 20 },
  { id: 'pears', name: 'Pears', category: 'fruit', startMonth: 8, startDay: 15, endMonth: 12, endDay: 15 },
  { id: 'persimmons', name: 'Persimmons', category: 'fruit', startMonth: 10, startDay: 1, endMonth: 12, endDay: 31 },
  { id: 'plums', name: 'Plums', category: 'fruit', startMonth: 6, startDay: 15, endMonth: 9, endDay: 30 },
  { id: 'pomegranates', name: 'Pomegranates', category: 'fruit', startMonth: 9, startDay: 15, endMonth: 12, endDay: 15 },
  { id: 'raspberries', name: 'Raspberries', category: 'fruit', startMonth: 6, startDay: 15, endMonth: 10, endDay: 31 },
  { id: 'strawberries', name: 'Strawberries', category: 'fruit', startMonth: 3, startDay: 15, endMonth: 10, endDay: 31 },
  { id: 'valencia-oranges', name: 'Valencia Oranges', category: 'fruit', startMonth: 3, startDay: 15, endMonth: 10, endDay: 15 },
  { id: 'watermelon', name: 'Watermelon', category: 'fruit', startMonth: 6, startDay: 15, endMonth: 9, endDay: 30 },

  // Vegetables (California Harvest)
  { id: 'artichokes', name: 'Artichokes', category: 'vegetable', startMonth: 3, startDay: 1, endMonth: 5, endDay: 31 },
  { id: 'asparagus', name: 'Asparagus', category: 'vegetable', startMonth: 2, startDay: 15, endMonth: 5, endDay: 31 },
  { id: 'beets', name: 'Beets', category: 'vegetable', startMonth: 9, startDay: 15, endMonth: 5, endDay: 15 },
  { id: 'bell-peppers', name: 'Bell Peppers', category: 'vegetable', startMonth: 7, startDay: 15, endMonth: 11, endDay: 15 },
  { id: 'broccoli', name: 'Broccoli', category: 'vegetable', startMonth: 10, startDay: 1, endMonth: 4, endDay: 30 },
  { id: 'brussels-sprouts', name: 'Brussels Sprouts', category: 'vegetable', startMonth: 9, startDay: 15, endMonth: 2, endDay: 28 },
  { id: 'carrots', name: 'Carrots', category: 'vegetable', startMonth: 10, startDay: 1, endMonth: 5, endDay: 31 },
  { id: 'cauliflower', name: 'Cauliflower', category: 'vegetable', startMonth: 10, startDay: 1, endMonth: 4, endDay: 30 },
  { id: 'chili-peppers', name: 'Chili Peppers', category: 'vegetable', startMonth: 7, startDay: 15, endMonth: 11, endDay: 15 },
  { id: 'cucumbers', name: 'Cucumbers', category: 'vegetable', startMonth: 6, startDay: 1, endMonth: 10, endDay: 15 },
  { id: 'eggplant', name: 'Eggplant', category: 'vegetable', startMonth: 7, startDay: 1, endMonth: 10, endDay: 31 },
  { id: 'fava-beans', name: 'Fava Beans', category: 'vegetable', startMonth: 4, startDay: 1, endMonth: 6, endDay: 30 },
  { id: 'green-beans', name: 'Green Beans', category: 'vegetable', startMonth: 6, startDay: 15, endMonth: 10, endDay: 15 },
  { id: 'kale-collard-greens', name: 'Kale & Collard Greens', category: 'vegetable', startMonth: 10, startDay: 1, endMonth: 5, endDay: 15 },
  { id: 'sugar-snap-peas', name: 'Sugar Snap Peas', category: 'vegetable', startMonth: 3, startDay: 15, endMonth: 6, endDay: 15 },
  { id: 'sweet-corn', name: 'Sweet Corn', category: 'vegetable', startMonth: 6, startDay: 15, endMonth: 9, endDay: 30 },
  { id: 'sweet-potatoes', name: 'Sweet Potatoes', category: 'vegetable', startMonth: 9, startDay: 1, endMonth: 2, endDay: 15 },
  { id: 'tomatoes', name: 'Tomatoes', category: 'vegetable', startMonth: 6, startDay: 15, endMonth: 10, endDay: 31 },
  { id: 'winter-squash-pumpkins', name: 'Winter Squash & Pumpkins', category: 'vegetable', startMonth: 9, startDay: 1, endMonth: 1, endDay: 31 },
  { id: 'zucchini-summer-squash', name: 'Zucchini & Summer Squash', category: 'vegetable', startMonth: 6, startDay: 1, endMonth: 10, endDay: 15 },

  // Sports Seasons
  { id: 'college-basketball', name: 'College Basketball', category: 'sport', startMonth: 11, startDay: 4, endMonth: 4, endDay: 8 },
  { id: 'college-football', name: 'College Football', category: 'sport', startMonth: 8, startDay: 24, endMonth: 1, endDay: 20 },
  { id: 'formula-1', name: 'Formula 1', category: 'sport', startMonth: 3, startDay: 1, endMonth: 12, endDay: 8 },
  { id: 'formula-e', name: 'Formula E', category: 'sport', startMonth: 12, startDay: 7, endMonth: 7, endDay: 26 },
  { id: 'mlb', name: 'Major League Baseball', category: 'sport', startMonth: 3, startDay: 28, endMonth: 11, endDay: 3 },
  { id: 'mls', name: 'Major League Soccer', category: 'sport', startMonth: 2, startDay: 22, endMonth: 12, endDay: 7 },
  { id: 'nba', name: 'National Basketball Association', category: 'sport', startMonth: 10, startDay: 22, endMonth: 6, endDay: 22 },
  { id: 'nfl', name: 'National Football League', category: 'sport', startMonth: 9, startDay: 5, endMonth: 2, endDay: 15 },
  { id: 'nhl', name: 'National Hockey League', category: 'sport', startMonth: 10, startDay: 8, endMonth: 6, endDay: 25 },
  { id: 'nwsl', name: "National Women's Soccer League", category: 'sport', startMonth: 3, startDay: 16, endMonth: 11, endDay: 23 },
  { id: 'pga-tour', name: 'PGA Tour Golf', category: 'sport', startMonth: 1, startDay: 4, endMonth: 9, endDay: 1 },
  { id: 'premier-league', name: 'Premier League', category: 'sport', startMonth: 8, startDay: 15, endMonth: 5, endDay: 25 },
  { id: 'wnba', name: "Women's National Basketball Association", category: 'sport', startMonth: 5, startDay: 14, endMonth: 10, endDay: 20 },

  // Sumo Tournaments (Bi-monthly Honbasho)
  { id: 'sumo-january-basho', name: 'January Basho, Tokyo (Sumo)', category: 'sport', startMonth: 1, startDay: 10, endMonth: 1, endDay: 25 },
  { id: 'sumo-march-basho', name: 'March Basho, Osaka (Sumo)', category: 'sport', startMonth: 3, startDay: 8, endMonth: 3, endDay: 23 },
  { id: 'sumo-may-basho', name: 'May Basho, Tokyo (Sumo)', category: 'sport', startMonth: 5, startDay: 10, endMonth: 5, endDay: 25 },
  { id: 'sumo-july-basho', name: 'July Basho, Nagoya (Sumo)', category: 'sport', startMonth: 7, startDay: 12, endMonth: 7, endDay: 27 },
  { id: 'sumo-september-basho', name: 'September Basho, Tokyo (Sumo)', category: 'sport', startMonth: 9, startDay: 13, endMonth: 9, endDay: 28 },
  { id: 'sumo-november-basho', name: 'November Basho, Fukuoka (Sumo)', category: 'sport', startMonth: 11, startDay: 8, endMonth: 11, endDay: 23 },

  // Tennis Tournaments (Grand Slams, Masters 1000, WTA 1000 & Cups)
  { id: 'tennis-united-cup', name: 'United Cup (WTA/ATP)', category: 'sport', startMonth: 1, startDay: 2, endMonth: 1, endDay: 11 },
  { id: 'tennis-australian-open', name: 'Australian Open (WTA/ATP)', category: 'sport', startMonth: 1, startDay: 12, endMonth: 1, endDay: 26 },
  { id: 'tennis-qatar-open', name: 'Qatar Open (WTA)', category: 'sport', startMonth: 2, startDay: 8, endMonth: 2, endDay: 14 },
  { id: 'tennis-dubai-championships', name: 'Dubai Championships (WTA)', category: 'sport', startMonth: 2, startDay: 15, endMonth: 2, endDay: 21 },
  { id: 'tennis-indian-wells-open', name: 'Indian Wells Open (WTA/ATP)', category: 'sport', startMonth: 3, startDay: 4, endMonth: 3, endDay: 15 },
  { id: 'tennis-miami-open', name: 'Miami Open (WTA/ATP)', category: 'sport', startMonth: 3, startDay: 17, endMonth: 3, endDay: 29 },
  { id: 'tennis-monte-carlo-masters', name: 'Monte-Carlo Masters (ATP)', category: 'sport', startMonth: 4, startDay: 5, endMonth: 4, endDay: 12 },
  { id: 'tennis-madrid-open', name: 'Madrid Open (WTA/ATP)', category: 'sport', startMonth: 4, startDay: 21, endMonth: 5, endDay: 3 },
  { id: 'tennis-italian-open', name: 'Italian Open (WTA/ATP)', category: 'sport', startMonth: 5, startDay: 5, endMonth: 5, endDay: 17 },
  { id: 'tennis-french-open', name: 'Roland Garros (WTA/ATP)', category: 'sport', startMonth: 5, startDay: 24, endMonth: 6, endDay: 7 },
  { id: 'tennis-wimbledon', name: 'Wimbledon (WTA/ATP)', category: 'sport', startMonth: 6, startDay: 29, endMonth: 7, endDay: 12 },
  { id: 'tennis-hopman-cup', name: 'Hopman Cup (WTA/ATP)', category: 'sport', startMonth: 7, startDay: 16, endMonth: 7, endDay: 20 },
  { id: 'tennis-olympics', name: 'Olympics (WTA/ATP)', category: 'sport', startMonth: 7, startDay: 26, endMonth: 8, endDay: 11 },
  { id: 'tennis-canadian-open', name: 'Canadian Open (WTA/ATP)', category: 'sport', startMonth: 8, startDay: 2, endMonth: 8, endDay: 13 },
  { id: 'tennis-cincinnati-open', name: 'Cincinnati Open (WTA/ATP)', category: 'sport', startMonth: 8, startDay: 13, endMonth: 8, endDay: 23 },
  { id: 'tennis-us-open', name: 'US Open (WTA/ATP)', category: 'sport', startMonth: 8, startDay: 31, endMonth: 9, endDay: 13 },
  { id: 'tennis-billie-jean-king-cup', name: 'Billie Jean King Cup (WTA)', category: 'sport', startMonth: 9, startDay: 22, endMonth: 9, endDay: 27 },
  { id: 'tennis-laver-cup', name: 'Laver Cup (ATP)', category: 'sport', startMonth: 9, startDay: 25, endMonth: 9, endDay: 27 },
  { id: 'tennis-china-open', name: 'China Open (WTA/ATP)', category: 'sport', startMonth: 9, startDay: 30, endMonth: 10, endDay: 11 },
  { id: 'tennis-shanghai-masters', name: 'Shanghai Masters (ATP)', category: 'sport', startMonth: 10, startDay: 7, endMonth: 10, endDay: 18 },
  { id: 'tennis-wuhan-open', name: 'Wuhan Open (WTA)', category: 'sport', startMonth: 10, startDay: 12, endMonth: 10, endDay: 18 },
  { id: 'tennis-paris-masters', name: 'Paris Masters (ATP)', category: 'sport', startMonth: 11, startDay: 2, endMonth: 11, endDay: 8 },
  { id: 'tennis-wta-finals', name: 'WTA Finals (WTA)', category: 'sport', startMonth: 11, startDay: 1, endMonth: 11, endDay: 8 },
  { id: 'tennis-atp-finals', name: 'ATP Finals (ATP)', category: 'sport', startMonth: 11, startDay: 10, endMonth: 11, endDay: 17 },
  { id: 'tennis-davis-cup', name: 'Davis Cup (ATP)', category: 'sport', startMonth: 11, startDay: 24, endMonth: 11, endDay: 29 },

  // PPA Pickleball Tour (Remaining 2026–2027 Non-Open Events)
  { id: 'ppa-masters-2027', name: 'Carvana Pickleball Masters (PPA)', category: 'sport', year: 2027, endYear: 2027, startMonth: 1, startDay: 11, endMonth: 1, endDay: 17 },
  { id: 'ppa-mesa-cup-2027', name: 'Carvana Mesa Cup (PPA)', category: 'sport', year: 2027, endYear: 2027, startMonth: 2, startDay: 15, endMonth: 2, endDay: 21 },
  { id: 'ppa-greater-zion-cup-2027', name: 'Greater Zion Cup (PPA)', category: 'sport', year: 2027, endYear: 2027, startMonth: 3, startDay: 22, endMonth: 3, endDay: 28 },
  { id: 'ppa-players-championships-2027', name: 'Veolia Pickleball Players Championships (PPA)', category: 'sport', year: 2027, endYear: 2027, startMonth: 4, startDay: 26, endMonth: 5, endDay: 2 },
  { id: 'ppa-finals-2027', name: 'PPA Finals (PPA)', category: 'sport', year: 2027, endYear: 2027, startMonth: 5, startDay: 10, endMonth: 5, endDay: 16 },

  // US Government Fiscal Year (1-week windows)
  { id: 'fiscal-year-start', name: 'Fiscal Year Start', category: 'civic', startMonth: 10, startDay: 1, endMonth: 10, endDay: 7 },
  { id: 'fiscal-year-end', name: 'Fiscal Year End', category: 'civic', startMonth: 9, startDay: 24, endMonth: 9, endDay: 30 },

  // Major US Holidays (Single-day exact dates)
  { id: 'holiday-new-years-day', name: "New Year's Day", category: 'holiday', startMonth: 1, startDay: 1, endMonth: 1, endDay: 1 },
  { id: 'holiday-mlk-day', name: 'Martin Luther King Jr. Day', category: 'holiday', startMonth: 1, startDay: 19, endMonth: 1, endDay: 19 },
  { id: 'holiday-groundhog-day', name: 'Groundhog Day', category: 'holiday', startMonth: 2, startDay: 2, endMonth: 2, endDay: 2 },
  { id: 'holiday-valentines-day', name: "Valentine's Day", category: 'holiday', startMonth: 2, startDay: 14, endMonth: 2, endDay: 14 },
  { id: 'holiday-presidents-day', name: "Presidents' Day", category: 'holiday', startMonth: 2, startDay: 16, endMonth: 2, endDay: 16 },
  { id: 'holiday-st-patricks-day', name: "St. Patrick's Day", category: 'holiday', startMonth: 3, startDay: 17, endMonth: 3, endDay: 17 },
  { id: 'holiday-easter', name: 'Easter', category: 'holiday', startMonth: 4, startDay: 5, endMonth: 4, endDay: 5 },
  { id: 'holiday-earth-day', name: 'Earth Day', category: 'holiday', startMonth: 4, startDay: 22, endMonth: 4, endDay: 22 },
  { id: 'holiday-mothers-day', name: "Mother's Day", category: 'holiday', startMonth: 5, startDay: 10, endMonth: 5, endDay: 10 },
  { id: 'holiday-memorial-day', name: 'Memorial Day', category: 'holiday', startMonth: 5, startDay: 25, endMonth: 5, endDay: 25 },
  { id: 'holiday-fathers-day', name: "Father's Day", category: 'holiday', startMonth: 6, startDay: 21, endMonth: 6, endDay: 21 },
  { id: 'holiday-juneteenth', name: 'Juneteenth', category: 'holiday', startMonth: 6, startDay: 19, endMonth: 6, endDay: 19 },
  { id: 'holiday-independence-day', name: 'Independence Day', category: 'holiday', startMonth: 7, startDay: 4, endMonth: 7, endDay: 4 },
  { id: 'holiday-labor-day', name: 'Labor Day', category: 'holiday', startMonth: 9, startDay: 7, endMonth: 9, endDay: 7 },
  { id: 'holiday-halloween', name: 'Halloween', category: 'holiday', startMonth: 10, startDay: 31, endMonth: 10, endDay: 31 },
  { id: 'holiday-veterans-day', name: 'Veterans Day', category: 'holiday', startMonth: 11, startDay: 11, endMonth: 11, endDay: 11 },
  { id: 'holiday-thanksgiving', name: 'Thanksgiving', category: 'holiday', startMonth: 11, startDay: 26, endMonth: 11, endDay: 26 },
  { id: 'holiday-christmas', name: 'Christmas', category: 'holiday', startMonth: 12, startDay: 25, endMonth: 12, endDay: 25 },
  { id: 'holiday-new-years-eve', name: "New Year's Eve", category: 'holiday', startMonth: 12, startDay: 31, endMonth: 12, endDay: 31 },

  // Year-specific observances
  { id: 'holiday-friday-the-13th-2026', name: 'Friday the 13th', category: 'holiday', year: 2026, startMonth: 11, startDay: 13, endMonth: 11, endDay: 13 },
  { id: 'holiday-friday-the-13th-2027', name: 'Friday the 13th', category: 'holiday', year: 2027, startMonth: 8, startDay: 13, endMonth: 8, endDay: 13 },
  { id: 'holiday-friday-the-13th-2028', name: 'Friday the 13th', category: 'holiday', year: 2028, startMonth: 10, startDay: 13, endMonth: 10, endDay: 13 },

  // Solar & Lunar Eclipses (2027–2028)
  { id: 'eclipse-solar-2027-02-06', name: 'Annular Solar Eclipse', category: 'eclipse', year: 2027, leadInDays: 3, startMonth: 2, startDay: 6, endMonth: 2, endDay: 6 },
  { id: 'eclipse-lunar-2027-02-20', name: 'Penumbral Lunar Eclipse', category: 'eclipse', year: 2027, leadInDays: 3, startMonth: 2, startDay: 20, endMonth: 2, endDay: 20 },
  { id: 'eclipse-lunar-2027-07-18', name: 'Penumbral Lunar Eclipse', category: 'eclipse', year: 2027, leadInDays: 3, startMonth: 7, startDay: 18, endMonth: 7, endDay: 18 },
  { id: 'eclipse-solar-2027-08-02', name: 'Total Solar Eclipse', category: 'eclipse', year: 2027, leadInDays: 3, startMonth: 8, startDay: 2, endMonth: 8, endDay: 2 },
  { id: 'eclipse-lunar-2027-08-17', name: 'Penumbral Lunar Eclipse', category: 'eclipse', year: 2027, leadInDays: 3, startMonth: 8, startDay: 17, endMonth: 8, endDay: 17 },
  { id: 'eclipse-lunar-2028-01-12', name: 'Partial Lunar Eclipse', category: 'eclipse', year: 2028, leadInDays: 3, startMonth: 1, startDay: 12, endMonth: 1, endDay: 12 },
  { id: 'eclipse-solar-2028-01-26', name: 'Annular Solar Eclipse', category: 'eclipse', year: 2028, leadInDays: 3, startMonth: 1, startDay: 26, endMonth: 1, endDay: 26 },
  { id: 'eclipse-lunar-2028-07-06', name: 'Partial Lunar Eclipse', category: 'eclipse', year: 2028, leadInDays: 3, startMonth: 7, startDay: 6, endMonth: 7, endDay: 6 },
  { id: 'eclipse-solar-2028-07-22', name: 'Total Solar Eclipse', category: 'eclipse', year: 2028, leadInDays: 3, startMonth: 7, startDay: 22, endMonth: 7, endDay: 22 },
  { id: 'eclipse-lunar-2028-12-31', name: 'Total Lunar Eclipse', category: 'eclipse', year: 2028, leadInDays: 3, startMonth: 12, startDay: 31, endMonth: 12, endDay: 31 },

  // 12 Zodiac Signs (Traditional Solar Dates)
  { id: 'zodiac-aries', name: 'Aries', category: 'zodiac', startMonth: 3, startDay: 21, endMonth: 4, endDay: 19 },
  { id: 'zodiac-taurus', name: 'Taurus', category: 'zodiac', startMonth: 4, startDay: 20, endMonth: 5, endDay: 20 },
  { id: 'zodiac-gemini', name: 'Gemini', category: 'zodiac', startMonth: 5, startDay: 21, endMonth: 6, endDay: 20 },
  { id: 'zodiac-cancer', name: 'Cancer', category: 'zodiac', startMonth: 6, startDay: 21, endMonth: 7, endDay: 22 },
  { id: 'zodiac-leo', name: 'Leo', category: 'zodiac', startMonth: 7, startDay: 23, endMonth: 8, endDay: 22 },
  { id: 'zodiac-virgo', name: 'Virgo', category: 'zodiac', startMonth: 8, startDay: 23, endMonth: 9, endDay: 22 },
  { id: 'zodiac-libra', name: 'Libra', category: 'zodiac', startMonth: 9, startDay: 23, endMonth: 10, endDay: 22 },
  { id: 'zodiac-scorpio', name: 'Scorpio', category: 'zodiac', startMonth: 10, startDay: 23, endMonth: 11, endDay: 21 },
  { id: 'zodiac-sagittarius', name: 'Sagittarius', category: 'zodiac', startMonth: 11, startDay: 22, endMonth: 12, endDay: 21 },
  { id: 'zodiac-capricorn', name: 'Capricorn', category: 'zodiac', startMonth: 12, startDay: 22, endMonth: 1, endDay: 19 },
  { id: 'zodiac-aquarius', name: 'Aquarius', category: 'zodiac', startMonth: 1, startDay: 20, endMonth: 2, endDay: 18 },
  { id: 'zodiac-pisces', name: 'Pisces', category: 'zodiac', startMonth: 2, startDay: 19, endMonth: 3, endDay: 20 },
]

export function isSingleDayHoliday(item: SeasonItem): boolean {
  return (
    item.category === 'holiday' &&
    item.startMonth === item.endMonth &&
    item.startDay === item.endDay &&
    (!item.year || !item.endYear || item.year === item.endYear)
  )
}

export function isEclipseItem(item: SeasonItem): boolean {
  return item.category === 'eclipse'
}

export function getEffectiveLeadInDays(item: SeasonItem): number {
  if (item.leadInDays !== null && item.leadInDays !== undefined && Number(item.leadInDays) > 0) {
    return Number(item.leadInDays)
  }
  if (item.category === 'eclipse') {
    return 3
  }
  if (isSingleDayHoliday(item)) {
    return 1
  }
  if (item.category === 'fruit' || item.category === 'vegetable' || item.category === 'sport') {
    return 7
  }
  return 0
}

export function getDaysUntilStart(item: SeasonItem, now: Date = new Date()): number | null {
  const currentYear = now.getFullYear()
  const todayMidnight = new Date(currentYear, now.getMonth(), now.getDate()).getTime()

  if (item.year) {
    const startMidnight = new Date(item.year, item.startMonth - 1, item.startDay).getTime()
    return Math.round((startMidnight - todayMidnight) / 86400000)
  }

  const startVal = item.startMonth * 100 + item.startDay
  const currentVal = (now.getMonth() + 1) * 100 + now.getDate()
  const startYear = currentVal > startVal ? currentYear + 1 : currentYear
  const startMidnight = new Date(startYear, item.startMonth - 1, item.startDay).getTime()
  return Math.round((startMidnight - todayMidnight) / 86400000)
}

export function getItemLeadInLabel(item: SeasonItem, now: Date = new Date()): string | null {
  if (isItemInSeason(item, now)) {
    return null
  }
  const leadInDays = getEffectiveLeadInDays(item)
  if (leadInDays <= 0) {
    return null
  }
  const diffDays = getDaysUntilStart(item, now)
  if (diffDays === null || diffDays <= 0 || diffDays > leadInDays) {
    return null
  }
  if (item.category === 'eclipse' || leadInDays <= 3) {
    if (diffDays === 1) return 'Tomorrow'
    if (diffDays === 2) return 'In 2 Days'
    if (diffDays === 3) return 'In 3 Days'
    return 'Coming Soon'
  }
  if (isSingleDayHoliday(item) && diffDays === 1) {
    return 'Tomorrow'
  }
  return 'Coming Soon'
}

export function getEclipseRelativeStatus(
  item: SeasonItem,
  now: Date = new Date()
): 'today' | 'tomorrow' | 'in-2-days' | 'in-3-days' | 'coming-soon' | null {
  if (!isEclipseItem(item)) {
    return null
  }

  const diffDays = getDaysUntilStart(item, now)
  if (diffDays === null) {
    return null
  }
  if (diffDays === 0) {
    return 'today'
  }
  const leadInDays = getEffectiveLeadInDays(item)
  if (diffDays > 0 && diffDays <= leadInDays) {
    if (diffDays === 1) return 'tomorrow'
    if (diffDays === 2) return 'in-2-days'
    if (diffDays === 3) return 'in-3-days'
    return 'coming-soon'
  }

  return null
}

export function getHolidayDayRelativeStatus(item: SeasonItem, now: Date = new Date()): 'today' | 'tomorrow' | 'yesterday' | null {
  if (!isSingleDayHoliday(item)) {
    return null
  }

  const currentYear = now.getFullYear()
  const todayMidnight = new Date(currentYear, now.getMonth(), now.getDate()).getTime()

  const years = item.year ? [item.year] : [currentYear - 1, currentYear, currentYear + 1]
  for (const year of years) {
    const holidayMidnight = new Date(year, item.startMonth - 1, item.startDay).getTime()
    const diffDays = Math.round((holidayMidnight - todayMidnight) / 86400000)

    if (diffDays === 0) {
      return 'today'
    }
    if (diffDays === 1) {
      return 'tomorrow'
    }
    if (diffDays === -1) {
      return 'yesterday'
    }
  }

  return null
}

export function isItemInSeason(item: SeasonItem, date: Date = new Date()): boolean {
  if (isEclipseItem(item)) {
    return getEclipseRelativeStatus(item, date) === 'today'
  }

  if (isSingleDayHoliday(item)) {
    return getHolidayDayRelativeStatus(item, date) === 'today'
  }

  const startVal = item.startMonth * 100 + item.startDay
  const endVal = item.endMonth * 100 + item.endDay

  if (item.year || item.endYear) {
    const startYear = item.year ?? date.getFullYear()
    const endYear = item.endYear ?? (startVal <= endVal ? startYear : startYear + 1)
    const targetMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
    const startMidnight = new Date(startYear, item.startMonth - 1, item.startDay).getTime()
    const endMidnight = new Date(endYear, item.endMonth - 1, item.endDay).getTime()
    return targetMidnight >= startMidnight && targetMidnight <= endMidnight
  }

  const month = date.getMonth() + 1
  const day = date.getDate()
  const currentVal = month * 100 + day

  if (startVal <= endVal) {
    return currentVal >= startVal && currentVal <= endVal
  }
  return currentVal >= startVal || currentVal <= endVal
}

export function isItemComingSoon(item: SeasonItem, now: Date = new Date(), daysThreshold?: number): boolean {
  if (isItemInSeason(item, now)) {
    return false
  }

  const effectiveThreshold = daysThreshold ?? getEffectiveLeadInDays(item)
  if (effectiveThreshold <= 0) {
    return false
  }

  const diffDays = getDaysUntilStart(item, now)
  return diffDays !== null && diffDays > 0 && diffDays <= effectiveThreshold
}

export function isItemEndingSoon(item: SeasonItem, now: Date = new Date(), daysThreshold: number = 10): boolean {
  if (!isItemInSeason(item, now)) {
    return false
  }

  if (
    item.category === 'holiday' ||
    item.category === 'zodiac' ||
    item.category === 'moon' ||
    item.category === 'civic' ||
    item.category === 'eclipse' ||
    item.category === 'other' ||
    item.id === 'fiscal-year-start' ||
    item.id === 'fiscal-year-end'
  ) {
    return false
  }

  const startVal = item.startMonth * 100 + item.startDay
  const endVal = item.endMonth * 100 + item.endDay
  const durationStartYear = item.year ?? 2026
  const durationEndYear = item.endYear ?? (startVal <= endVal ? durationStartYear : durationStartYear + 1)
  const durationDays = Math.round(
    (new Date(durationEndYear, item.endMonth - 1, item.endDay).getTime() -
      new Date(durationStartYear, item.startMonth - 1, item.startDay).getTime()) /
      86400000
  )

  // For Sumo, Tennis, and other short events lasting 14 days or less, show Ending Soon 2 days in advance
  const isShortEvent = item.id.startsWith('tennis-') || item.id.startsWith('sumo-') || durationDays <= 14
  const effectiveThreshold = isShortEvent ? 2 : daysThreshold

  const currentYear = now.getFullYear()
  const todayStart = new Date(currentYear, now.getMonth(), now.getDate()).getTime()
  const currentVal = (now.getMonth() + 1) * 100 + now.getDate()

  let endYear = item.endYear ?? (item.year ? (startVal <= endVal ? item.year : item.year + 1) : currentYear)
  if (!item.year && !item.endYear && startVal > endVal && currentVal >= startVal) {
    endYear = currentYear + 1
  }

  const endDate = new Date(endYear, item.endMonth - 1, item.endDay).getTime()
  const diffDays = Math.round((endDate - todayStart) / 86400000)

  return diffDays >= 0 && diffDays <= effectiveThreshold
}

export function formatApproximateDate(month: number, day: number): string {
  const monthName = MONTH_NAMES[month - 1] || ''
  if (day <= 8) {
    return monthName
  }
  if (day <= 21) {
    return `Mid-${monthName}`
  }
  return `End of ${monthName}`
}

export function formatActualDate(month: number, day: number, year?: number | null): string {
  const monthName = MONTH_NAMES[month - 1] || ''
  return year ? `${monthName} ${day}, ${year}` : `${monthName} ${day}`
}

export function getSportSeasonYears(item: SeasonItem, now: Date = new Date()): {
  currentStartYear: number
  currentEndYear: number
  nextStartYear: number
  nextEndYear: number
} {
  const currentYear = now.getFullYear()
  const currentVal = (now.getMonth() + 1) * 100 + now.getDate()
  const startVal = item.startMonth * 100 + item.startDay
  const endVal = item.endMonth * 100 + item.endDay

  const rollsOver = startVal > endVal

  let currentStartYear: number
  let currentEndYear: number

  if (item.year || item.endYear) {
    currentStartYear = item.year ?? currentYear
    currentEndYear = item.endYear ?? (rollsOver ? currentStartYear + 1 : currentStartYear)
  } else if (rollsOver) {
    if (currentVal <= endVal) {
      currentStartYear = currentYear - 1
      currentEndYear = currentYear
    } else {
      currentStartYear = currentYear
      currentEndYear = currentYear + 1
    }
  } else {
    currentStartYear = currentYear
    currentEndYear = currentYear
  }

  return {
    currentStartYear,
    currentEndYear,
    nextStartYear: currentStartYear + 1,
    nextEndYear: currentEndYear + 1,
  }
}

export function formatDateRange(item: SeasonItem, now: Date = new Date()): string {
  const hasExplicitYears = Boolean(item.year || item.endYear)
  if (
    item.category === 'sport' ||
    item.category === 'civic' ||
    item.category === 'holiday' ||
    item.category === 'zodiac' ||
    item.category === 'moon' ||
    item.category === 'eclipse' ||
    item.category === 'other' ||
    hasExplicitYears
  ) {
    if (item.category === 'sport') {
      const { currentStartYear, currentEndYear } = getSportSeasonYears(item, now)
      const startStr = formatActualDate(item.startMonth, item.startDay, currentStartYear)
      const endStr = formatActualDate(item.endMonth, item.endDay, currentEndYear)
      return `${startStr} – ${endStr}`
    }

    const startVal = item.startMonth * 100 + item.startDay
    const endVal = item.endMonth * 100 + item.endDay
    const startYear = item.year ?? null
    const endYear = item.endYear ?? (startYear ? (startVal <= endVal ? startYear : startYear + 1) : null)

    if (item.startMonth === item.endMonth && item.startDay === item.endDay && startYear === endYear) {
      return formatActualDate(item.startMonth, item.startDay, startYear)
    }

    if (hasExplicitYears) {
      const resolvedStartYear = startYear ?? now.getFullYear()
      const resolvedEndYear = endYear ?? (startVal <= endVal ? resolvedStartYear : resolvedStartYear + 1)
      const startStr = formatActualDate(item.startMonth, item.startDay, resolvedStartYear)
      const endStr = formatActualDate(item.endMonth, item.endDay, resolvedEndYear)
      return `${startStr} – ${endStr}`
    }

    const startStr = formatActualDate(item.startMonth, item.startDay)
    const endStr = formatActualDate(item.endMonth, item.endDay)
    return `${startStr} – ${endStr}`
  }

  const startStr = formatApproximateDate(item.startMonth, item.startDay)
  const endStr = formatApproximateDate(item.endMonth, item.endDay)
  return `${startStr} – ${endStr}`
}

export function formatNextSeasonRange(item: SeasonItem, now: Date = new Date()): string | null {
  if (item.category !== 'sport') {
    return null
  }

  const { nextStartYear, nextEndYear } = getSportSeasonYears(item, now)
  const startStr = formatActualDate(item.startMonth, item.startDay, nextStartYear)
  const endStr = formatActualDate(item.endMonth, item.endDay, nextEndYear)
  return `${startStr} – ${endStr}`
}

export function getCurrentMoonPhaseItem(now: Date = new Date()): SeasonItem {
  // Known reference new moon: 2000-01-06 18:14 UTC
  const ref = Date.UTC(2000, 0, 6, 18, 14, 0)
  const nowMs = now.getTime()
  const synodicMs = 29.53058867 * 86400000
  const ageMs = ((nowMs - ref) % synodicMs + synodicMs) % synodicMs
  const phaseFraction = ageMs / synodicMs
  const phaseIndex = Math.floor(phaseFraction * 8) % 8

  const phases = [
    { name: 'New Moon', slug: 'new-moon' },
    { name: 'Waxing Crescent', slug: 'waxing-crescent' },
    { name: 'First Quarter', slug: 'first-quarter' },
    { name: 'Waxing Gibbous', slug: 'waxing-gibbous' },
    { name: 'Full Moon', slug: 'full-moon' },
    { name: 'Waning Gibbous', slug: 'waning-gibbous' },
    { name: 'Third Quarter', slug: 'third-quarter' },
    { name: 'Waning Crescent', slug: 'waning-crescent' },
  ]

  const phase = phases[phaseIndex]
  const phaseLengthMs = synodicMs / 8
  const phaseStartMs = nowMs - (ageMs % phaseLengthMs)
  const phaseEndMs = phaseStartMs + phaseLengthMs

  const startDate = new Date(phaseStartMs)
  const endDate = new Date(phaseEndMs)

  return {
    id: `moon-${phase.slug}`,
    name: phase.name,
    category: 'moon',
    startMonth: startDate.getMonth() + 1,
    startDay: startDate.getDate(),
    endMonth: endDate.getMonth() + 1,
    endDay: endDate.getDate(),
  }
}
