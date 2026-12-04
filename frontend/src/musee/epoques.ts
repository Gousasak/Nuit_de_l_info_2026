import epoque2006 from './2006/Epoque'
import epoque2008 from './2008/Epoque'
import epoque2011 from './2011/Epoque'
import epoque2016 from './2016/Epoque'
import epoque2019 from './2019/Epoque'
import epoque2020 from './2020/Epoque'
import epoque2024 from './2024/Epoque'
import epoque2025 from './2025/Epoque'
import epoque2026 from './2026/Epoque'
import epoque2027 from './2027/Epoque'
import epoque2035 from './2035/Epoque'
import epoque2038 from './2038/Epoque'
import epoque2046 from './2046/Epoque'

type Epoque = typeof epoque2020 & { fictional?: boolean }

export const epoques: Epoque[] = [
  epoque2006,
  epoque2008,
  epoque2011,
  epoque2016,
  epoque2019,
  epoque2020,
  epoque2024,
  epoque2025,
  epoque2026,
  epoque2027,
  epoque2035,
  epoque2038,
  epoque2046,
]
