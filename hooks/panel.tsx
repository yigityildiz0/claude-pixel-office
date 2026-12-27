// Panelin çizimi: üç düzen (dar, orta, geniş), iki sekme (Ofis, Sayaçlar), açılır Ayarlar ve terminalin metin
// görünümü. Sahne hud.ts'ten resim olarak gelir; özet, çağrı ve liste yüzeyin kendi yazısıyla yazılır.
import type { EngineInterface, RenderElement, RenderInput } from 'claude-code'
import { atom, read, update } from 'claude-code'
import type { BreakdownItem, Tab, UiPrefs, Worker } from '../types'
import { paneSeen, refreshBreakdown, syncCosts } from './algilama'
import { type Tercih, saveTercih } from './tercih'
import { type Snap, keepSnap, paint, present, readSnap, shownSnap, yerlesimi } from './cizim'
import { DILLER, DIL_ADI, type Lang, getLang, pct, setLang, t, tx, sec } from './dil'
import { DURUM } from './durum'
import { bul, defterResmi, defterYazisi, surprizOf } from './defter'
import { gosteriKisisi, gosteriYazisi } from './gosteri'
import { yuz } from './yuz'
import { PRICE_DATE } from './fiyat'
import { type HudInput, KATEGORI_RENGI, altYazisi, categoryName, claudeTag, limitForecast, ozetParcalari, useHudTheme } from './hud'
import { type Durum, adOf, durumOf, istek, kilitOf, modelOf, ozetOf, saatYazisi, satir, sirala, sureOf } from './kisi'
import { kalanPct } from './kota'
import { esc, fmtTokens, limitLabel, modelLabel, modelLine, resetIn, yerel } from './logic'
import { usdText } from './maliyet'
import { dokunus, hizKalan, hizlandir, kirbacDegis, surenTepki } from './tepki'
import { type Bolge, type Yama, bolgeler, yama } from './yama'

const breakdownA = atom({ plugin: 'piksel-ofis', key: 'breakdown' } as const, DURUM.breakdown.ilk, DURUM.breakdown.sekil)
const frameA = atom({ plugin: 'piksel-ofis', key: 'frame' } as const, DURUM.frame.ilk, DURUM.frame.sekil)
const defterA = atom({ plugin: 'piksel-ofis', key: 'defter' } as const, DURUM.defter.ilk, DURUM.defter.sekil)
const gosteriA = atom({ plugin: 'piksel-ofis', key: 'gosteri' } as const, DURUM.gosteri.ilk, DURUM.gosteri.sekil)
const prefsA = atom({ plugin: 'piksel-ofis', key: 'prefs' } as const, DURUM.prefs.ilk, DURUM.prefs.sekil)
const tepkiA = atom({ plugin: 'piksel-ofis', key: 'tepki' } as const, DURUM.tepki.ilk, DURUM.tepki.sekil)
const themeA = atom({ plugin: 'piksel-ofis', key: 'theme' } as const, DURUM.theme.ilk, DURUM.theme.sekil)

type $ = EngineInterface
type Girdi = RenderInput<'Pane'>

// —— ölçü ——

/** Masaüstünün bir panel hücresi yaklaşık bu kadar pikseldir. */
const HUCRE_X = 8
const HUCRE_Y = 17
/** Panelin resmin çevresinde bıraktığı pay (px). */
const PAY = 40
/** Geniş düzende sağ sütun ve aralık (hücre). */
const SUTUN = 40
const ARALIK = 2

export type Duzen = 'dar' | 'orta' | 'genis'
export type Olcu = { duzen: Duzen; en: number; sahneEn: number; sahneBoy: number; listeEn: number }

/**
 * Panelin düzeni ve resmin boyu. Yalnız panelin boyuna bakar: çağrı kartı ya da liste uzayınca resim boy
 * değiştirmez, yoksa ızgara yeniden kurulur ve kapıya yürüyen kişi yerine ışınlanırdı.
 */
export function olcuOf(sutun: number, satirSayisi: number): Olcu {
  // yüzey boyunu bildirmediyse makul bir panel varsayılır
  const en = Math.max(260, Math.round((Number.isFinite(sutun) ? sutun : 60) * HUCRE_X) - PAY)
  const boy = Math.round((Number.isFinite(satirSayisi) ? satirSayisi : 40) * HUCRE_Y)
  if (en >= 900) {
    const sahneEn = en - (SUTUN + ARALIK) * HUCRE_X

    return { duzen: 'genis', en, sahneEn, sahneBoy: Math.max(240, boy - 16), listeEn: SUTUN * HUCRE_X }
  }
  // iki sütunlu liste ve tek satırlık başlık ancak bu enden sonra kırpılmadan sığar
  if (en >= 640) return { duzen: 'orta', en, sahneEn: en, sahneBoy: Math.max(240, Math.round((boy - 60) * 0.72)), listeEn: Math.floor(en / 2) - 8 }

  // tek sütun: en genişledikçe resim daha çok yer alır, odalar adlarıyla sığsın
  return { duzen: 'dar', en, sahneEn: en, sahneBoy: Math.max(220, Math.round((boy - 80) * (en >= 440 ? 0.72 : 0.62))), listeEn: en }
}

/** Eski kayıtlardaki sekme adları yenilerine düşer. */
export const sekmeOf = (tab: string | undefined): Tab => (tab === 'sayac' || tab === 'baglam' || tab === 'maliyet' ? 'sayac' : 'ofis')

// —— renk: temaya göre okunan durum yazıları ——

const RENK = {
  dark: { bekleyen: '#F0A92E', takilan: '#F0897B', iz: '#3A3A3A', dolu: '#8FB3B8' },
  light: { bekleyen: '#96600A', takilan: '#B3372B', iz: '#D8D4CB', dolu: '#4D7C84' },
} as const
type Tema = keyof typeof RENK
/** Kartların kendi zemini vardır; yazısı iki temada da aynıdır. */
const KART = { bekleyen: { zemin: '#F0A92E', yazi: '#241803', soluk: '#4A3206' }, kilit: { zemin: '#B8322A', yazi: '#FFF4EE', soluk: '#FFE0D8' } } as const

const durumRengi = (d: Durum, tema: Tema): string | undefined => (d === 'bekliyor' ? RENK[tema].bekleyen : d === 'takildi' ? RENK[tema].takilan : undefined)

/** Üç parçalı söz ('Görev dağıtıyor · Plan 3/7 · Üç işi dağıtıyorum') satıra sığmazsa ortadaki düşer; işin kendisi kalır. */
export function kisalt(soz: string, en: number): string {
  const parca = soz.split(' · ')
  while (parca.length > 2 && parca.join(' · ').length * 5.3 > en) parca.splice(1, 1)

  return parca.join(' · ')
}

/** Yatay çubuk: dolu parçalar soldan sıralanır, kalan yer iz rengindedir. */
export function cubuk(en: number, parcalar: ReadonlyArray<{ oran: number; renk: string }>, iz: string): string {
  let x = 0
  const ic = parcalar
    .map(p => {
      const w = Math.max(0, Math.min(en - x, Math.round(p.oran * en)))
      const s = w > 0 ? `<rect x="${x}" width="${w}" height="8" fill="${esc(p.renk)}"/>` : ''
      x += w

      return s
    })
    .join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${en} 8" width="${en}" height="8" shape-rendering="crispEdges"><rect width="${en}" height="8" fill="${iz}"/>${ic}</svg>`
}

/** Tıklanabilir boşluk: görünmez, ama yeri vardır. */
const bosluk = (w: number, h: number): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" width="${w}" height="${h}" preserveAspectRatio="none"/>`
/** Kırbaç simgesi: sapı ve kıvrık ipi. */
export const kirbacSimgesi = (elde: boolean): string => {
  const c = elde ? '#D9822B' : '#8A6A4A'

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="24" height="24" shape-rendering="crispEdges"><path fill="#6B3F1F" d="M2 13h1v2h-1zM3 11h1v2h-1zM4 9h1v2h-1z"/><path fill="${c}" d="M5 7h1v2h-1zM6 5h1v2h-1zM7 4h2v1h-2zM9 3h3v1h-3zM12 4h1v1h-1zM13 5h1v3h-1zM12 8h1v1h-1zM10 9h2v1h-2zM9 10h1v2h-1zM10 12h3v1h-3z"/></svg>`
}

/** Konuşma balonu: yanındaki düğme sohbete yazar. */
const sohbetSimgesi = (koyu: boolean): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="24" height="24" shape-rendering="crispEdges"><path fill="${koyu ? '#8FB3B8' : '#4D7C84'}" d="M3 2h10v1h1v7h-1v1h-6v1h-1v1h-1v1h-1v-3h-1v-1h-1v-7h1z"/><path fill="${koyu ? '#1E2A2C' : '#FFFFFF'}" d="M5 6h2v2h-2zM8 6h1v2h-1zM10 6h1v2h-1z"/></svg>`

/** Kırbaç eldeyken odanın çevresi: ip gibi burgulu çerçeve, köşede kırbacın kendisi. */
const kirbacCercevesi = (w: number, h: number): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges"><g fill="none" stroke-width="4"><path stroke="#6B3F1F" d="M2 2h${w - 4}v${h - 4}h-${w - 4}z"/><path stroke="#F0A92E" stroke-dasharray="10 6" d="M2 2h${w - 4}v${h - 4}h-${w - 4}z"/></g><path fill="#6B3F1F" d="M0 0h32v32h-32z"/><path fill="#FFF3D6" d="M2 2h28v28h-28z"/>${kirbacSimgesi(true).replace('<svg ', '<svg x="4" y="4" ')}</svg>`

/** "Daha hızlı ol de"nin sonucu. */
const hizDurumu = (n: 'gidiyor' | 'gitti' | 'kutuda' | 'olmadi'): string =>
  n === 'kutuda'
    ? tx('Mesaj kutusunda: göndermek sana kaldı.', 'In your message box: send it when you like.')
    : n === 'olmadi'
      ? tx('Şu an iletilemedi.', 'Could not pass it on just now.')
      : tx('İletildi. Bir dakika sonra yine söyleyebilirsin.', 'Passed on. You can say it again in a minute.')

/** Ekip boşken özetin yerine geçen söz. */
const bosOzet = (boss: Worker | undefined, now: number): string =>
  boss && durumOf(boss, now) === 'calisiyor' ? tx('Patron tek başına çalışıyor', 'The boss is working alone') : tx('Ofis sakin', 'The office is quiet')

/** Biten bu kadarı geçince ve liste uzunsa bitenler tek satırda toplanır. */
const COK_BITEN = 3
const UZUN_LISTE = 10

export async function panelCiz($: $, e: Girdi): Promise<RenderElement> {
  const els = $.ui.resolve(e)
  const { Box, Text, Button } = els
  const Svg = e.surface !== 'terminal' && 'Svg' in els && els.Svg ? els.Svg : null
  const prefs = await read($, prefsA)
  setLang(prefs.lang)
  // panel görünüyor: arka plandan dönüldüyse resim hemen güncellenir
  if (paneSeen($, await $.clock.now())) void paint($).catch(() => undefined)
  const tema: Tema = e.surface === 'desktop' ? await read($, themeA) : 'dark'
  await read($, frameA)
  const sekme = sekmeOf(prefs.tab)
  // Ofis sekmesi son karenin değerleriyle çizilir (resim ve liste aynı ânı anlatır); ötekiler canlı okur
  const ofiste = sekme === 'ofis' && Svg !== null
  const live: Snap = (ofiste ? shownSnap() : undefined) ?? (await readSnap($))
  if (ofiste) keepSnap(live)
  useHudTheme(tema)
  const now = await $.clock.now()
  const { workers, usage } = live
  const boss = workers.find(w => w.id === 'boss')
  const o = olcuOf(e.props.bodyColumns, e.props.scroll.bodyRows)

  const sakla = (f: (p: UiPrefs) => Partial<Tercih>) => () => void saveTercih($, f)
  const sekmeAc = (tab: Tab) => () => {
    void update($, prefsA, p => ({ ...p, tab }))
    if (tab !== 'sayac') return
    void refreshBreakdown($).catch(() => undefined)
    // günlük taraması yalnız sayaçlar görünürken çalışır
    void syncCosts($).catch(() => undefined)
  }

  // —— üst satır: sekmeler ve ayarlar ——

  const acik = prefs.settings === true
  const sekmeler = (
    <Box key="sekmeler" flexDirection="row" gap="xs" alignItems="center">
      <Button key="tab-ofis" label={tx('Ofis', 'Office')} variant={sekme === 'ofis' ? 'primary' : 'secondary'} onPress={sekmeAc('ofis')} />
      <Button key="tab-sayac" label={tx('Sayaçlar', 'Meters')} variant={sekme === 'sayac' ? 'primary' : 'secondary'} onPress={sekmeAc('sayac')} />
    </Box>
  )
  const ayarDugmesi = (
    <Button
      key="settings"
      label={`${tx('Ayarlar', 'Settings')} ${acik ? '▴' : '▾'}`}
      variant="secondary"
      dimColor={!acik}
      onPress={() => void update($, prefsA, p => ({ ...p, settings: p.settings !== true }))}
    />
  )
  const defter = await read($, defterA)
  const defterCizimi = acik && Svg ? defterResmi(defter, tema === 'dark') : undefined
  const ayarlar = acik ? (
    <Box key="ayarlar" flexDirection="column" gap="xs">
      <Box flexDirection="row" gap="xs" flexWrap="wrap" alignItems="center">
        <Button
          key="motion"
          label={prefs.motion ? tx('Hareket: açık', 'Motion: on') : tx('Hareket: kapalı', 'Motion: off')}
          onPress={sakla(p => ({ motion: !p.motion }))}
        />
        <Button
          key="lang"
          label={DIL_ADI[getLang()]}
          onPress={() => {
            const lang = DILLER[(DILLER.indexOf(getLang()) + 1) % DILLER.length] as Lang
            setLang(lang)
            void saveTercih($, () => ({ lang }))
          }}
        />
      </Box>
      <Box key="defter" flexDirection="column" gap="xs">
        <Text dimColor size="footnote" tabular>
          {defterYazisi(defter)}
        </Text>
        <Text dimColor size="footnote">
          {sec('İpucu: aynı yere art arda dokun. Kimi sürpriz de günü gelince kendi çıkar.', 'Hint: poke the same spot again and again. A few turn up by themselves on the right day.', 'Tipp: Tipp mehrmals auf dieselbe Stelle. Manche kommen am richtigen Tag von selbst.', 'Pista: toca varias veces el mismo sitio. Algunas aparecen solas el día indicado.', 'Astuce : touche plusieurs fois le même endroit. Certaines viennent seules le bon jour.')}
        </Text>
        {Svg && defterCizimi ? <Svg source={defterCizimi.svg} alt={defterYazisi(defter)} width={defterCizimi.w} height={defterCizimi.h} /> : null}
      </Box>
    </Box>
  ) : null

  // —— özet, çağrı, alt satır ——

  const ozet = ozetOf(workers, now)
  const parcalar = ozetParcalari(ozet)
  const ozetSatiri = (
    <Box key="ozet">
      <Text>
        {parcalar.length === 0 ? <Text dimColor>{bosOzet(boss, now)}</Text> : null}
        {parcalar.map((p, i) => (
          <Text
            key={p.tur}
            color={p.tur === 'bekleyen' ? RENK[tema].bekleyen : p.tur === 'takilan' ? RENK[tema].takilan : undefined}
            dimColor={p.tur === 'biten' || p.tur === 'bosta'}
            weight={p.tur === 'bekleyen' || p.tur === 'takilan' ? 'semibold' : undefined}
          >
            {`${i > 0 ? ' · ' : ''}${p.yazi}`}
          </Text>
        ))}
      </Text>
    </Box>
  )

  /** Ajanın konuşmasını ana ekranda açar; dış ajanın açılacak konuşması yoktur. */
  const acilir = (w: Worker): boolean => w.kind !== 'external' && !w.via && !gosteriKisisi(w)
  const ac = (w: Worker) => () => void Promise.resolve($.ui.view(w.id === 'boss' ? {} : { agentId: w.id })).catch(() => undefined)

  const kilit = kilitOf(workers, now)
  const cagrilan = ozet.bekleyen[0]
  const cagri = kilit ? (
    <Box key="kilit" flexDirection="column" paddingX="sm" paddingY="xs" backgroundColor={KART.kilit.zemin}>
      <Text color={KART.kilit.yazi} weight="semibold">
        {kilit.neden}
      </Text>
      <Text color={KART.kilit.soluk} size="footnote">
        {kilit.resetAt
          ? sec(
              `${saatYazisi(kilit.resetAt)} saatinde yenilenir (${resetIn(new Date(kilit.resetAt).toISOString(), now)} sonra)`,
              `Renews at ${saatYazisi(kilit.resetAt)} (in ${resetIn(new Date(kilit.resetAt).toISOString(), now)})`, `Erneuert um ${saatYazisi(kilit.resetAt)} (in ${resetIn(new Date(kilit.resetAt).toISOString(), now)})`, `Se renueva a las ${saatYazisi(kilit.resetAt)} (en ${resetIn(new Date(kilit.resetAt).toISOString(), now)})`, `Renouvelé à ${saatYazisi(kilit.resetAt)} (dans ${resetIn(new Date(kilit.resetAt).toISOString(), now)})`,
            )
          : tx('Herkes bunu bekliyor', 'Everyone is waiting for this')}
      </Text>
    </Box>
  ) : cagrilan ? (
    <Box key="cagri" flexDirection="row" gap="sm" alignItems="center" paddingX="sm" paddingY="xs" backgroundColor={KART.bekleyen.zemin}>
      {Svg ? <Svg source={yuz(cagrilan, 36)} alt={adOf(cagrilan)} width={36} height={36} /> : null}
      <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>
        <Text color={KART.bekleyen.yazi} weight="semibold" wrap="truncate-end">
          {`${adOf(cagrilan)} · ${sureOf(cagrilan, now)}${ozet.bekleyen.length > 1 ? sec(` · ${ozet.bekleyen.length - 1} kişi daha`, ` · ${ozet.bekleyen.length - 1} more`, ` · noch ${ozet.bekleyen.length - 1}`, ` · ${ozet.bekleyen.length - 1} más`, ` · ${ozet.bekleyen.length - 1} de plus`) : ''}`}
        </Text>
        <Text color={KART.bekleyen.soluk} size="footnote">
          {istek(cagrilan)}
        </Text>
      </Box>
      {acilir(cagrilan) ? <Button key={`ac-${cagrilan.id}`} label={tx('Aç', 'Open')} onPress={ac(cagrilan)} /> : null}
    </Box>
  ) : null

  // gösteri sürerken her düzende ve sekmede yazar: uydurma ekip gerçek sanılmasın
  const gosteri = live.gosteri ? (
    <Box key="gosteri" flexDirection="row" gap="sm" alignItems="center" flexWrap="wrap">
      <Text color={RENK[tema].bekleyen} weight="semibold">
        {gosteriYazisi()}
      </Text>
      <Button key="gosteri-dur" label={sec('Gösteriyi bitir', 'End the demo', 'Vorführung beenden', 'Terminar la demostración', 'Arrêter la démo')} variant="secondary" onPress={() => void update($, gosteriA, () => null).then(() => paint($)).catch(() => undefined)} />
    </Box>
  ) : null
  const altYazi = altYazisi(live, now)
  const altSatir = altYazi ? (
    <Box key="alt">
      <Text dimColor size="footnote" tabular>
        {altYazi}
      </Text>
    </Box>
  ) : null

  // —— liste ——

  const sirali = sirala(workers, now).filter(w => kilit !== undefined || w !== cagrilan)
  const bitenler = sirali.filter(w => w.id !== 'boss' && durumOf(w, now) === 'bitti')
  const topla = bitenler.length > COK_BITEN && sirali.length > UZUN_LISTE
  const gorunen = topla ? sirali.filter(w => !bitenler.includes(w)) : sirali

  /** Model ve efor; model adından anlaşılmayan platform da yazılır ('Sonnet 4.5 · Antigravity'). */
  const modelVeEfor = (w: Worker): string => {
    if (!w.model) return modelOf(w)
    const ad = modelLabel(w.model, w.via)
    const platform = w.via === 'agy' && !/^Gemini/.test(ad) ? 'Antigravity' : w.via === 'gpt' && !/^GPT/.test(ad) ? 'Codex' : ''

    return [modelLine(w.model, w.effort, w.via), platform].filter(Boolean).join(' · ')
  }
  const kisiSatiri = (w: Worker): RenderElement => {
    const d = durumOf(w, now)
    const soluk = d === 'bitti' || d === 'bosta'
    const is = kisalt(satir(w, now), o.listeEn - 44)
    // sağdaki bilgi adı kısaltmaz: sığmazsa önce efor, sonra model düşer (süre hep yazılır)
    const sigar = (s: string): boolean => adOf(w).length * 7.8 + s.length * 6.4 + 60 <= o.listeEn
    const sag = [modelVeEfor(w), modelOf(w)].map(m => [m, sureOf(w, now)].filter(Boolean).join(' · ')).find(sigar) ?? sureOf(w, now)
    const ic = (
      <Box flexDirection="row" gap="sm" alignItems="center" width="100%">
        {Svg ? <Svg source={yuz(w, 36)} alt={adOf(w)} width={36} height={36} /> : null}
        <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>
          <Box flexDirection="row" gap="sm" alignItems="center" justifyContent="space-between">
            <Text weight="semibold" dimColor={soluk} wrap="truncate-end">
              {adOf(w)}
            </Text>
            <Box flexShrink={0}>
              <Text dimColor size="footnote" tabular>
                {sag}
              </Text>
            </Box>
          </Box>
          <Text size="footnote" color={durumRengi(d, tema)} dimColor={durumRengi(d, tema) === undefined} wrap="truncate-end">
            {is}
          </Text>
        </Box>
      </Box>
    )
    if (!acilir(w))
      return (
        <Box key={`kisi-${w.id}`} paddingY="xs">
          {ic}
        </Box>
      )

    return (
      <Button key={`kisi-${w.id}`} plain label={[adOf(w), sag, is].filter(Boolean).join(' · ')} onPress={ac(w)}>
        {ic}
      </Button>
    )
  }
  const bitenSatiri = topla ? (
    <Text key="bitenler" dimColor size="footnote">
      {`${tx('Bitti', 'Done')} (${bitenler.length}): ${bitenler.map(adOf).join(', ')}`}
    </Text>
  ) : null
  const listeSutunu = (kisiler: readonly Worker[], key: string, width?: string): RenderElement => (
    <Box key={key} flexDirection="column" gap="xs" width={width} minWidth={0}>
      {kisiler.map(kisiSatiri)}
    </Box>
  )

  // —— Sayaçlar ——

  const cizgi = (en: number, parca: ReadonlyArray<{ oran: number; renk: string }>, alt: string): RenderElement | null =>
    Svg ? <Svg source={cubuk(en, parca, RENK[tema].iz)} alt={alt} width={en} height={8} /> : null
  const bolumEn = o.duzen === 'genis' ? Math.floor((o.en - 64) / 3) : o.en
  const baslik = (s: string, sag = ''): RenderElement => (
    <Box flexDirection="row" gap="sm" justifyContent="space-between" alignItems="center">
      <Text weight="semibold">{s}</Text>
      {sag ? (
        <Text dimColor size="footnote" tabular>
          {sag}
        </Text>
      ) : null}
    </Box>
  )
  const kalem = (key: string, ad: string, deger: string, renk?: string): RenderElement => (
    <Box key={key} flexDirection="row" gap="sm" justifyContent="space-between" alignItems="center">
      <Text wrap="truncate-end">
        {renk ? <Text color={renk}>{'■ '}</Text> : null}
        {ad}
      </Text>
      <Text dimColor tabular>
        {deger}
      </Text>
    </Box>
  )

  const baglamBolumu = async (): Promise<RenderElement> => {
    const b = await read($, breakdownA)
    const kullanilan = b ? b.categories.filter(c => c.kind === 'used' && c.tokens > 0).sort((x, y) => y.tokens - x.tokens) : []
    const renk = (i: number): string => KATEGORI_RENGI[i % KATEGORI_RENGI.length] as string
    const tek = [
      ...(b?.memory ?? []).map(x => ({ ...x, tur: tx('bellek', 'memory') })),
      ...(b?.mcp ?? []).map(x => ({ ...x, tur: 'MCP' })),
      ...(b?.skills ?? []).map(x => ({ ...x, tur: tx('beceri', 'skill') })),
    ] as Array<BreakdownItem & { tur: string }>
    const buyukler = tek.sort((x, y) => y.tokens - x.tokens).slice(0, 5)
    const dolu = b ? b.pct : usage.ctxPct
    const token = b ? `${fmtTokens(b.total)} / ${fmtTokens(b.max)}` : usage.ctxTokens ? `${fmtTokens(usage.ctxTokens)} / ${fmtTokens(usage.ctxWindow)}` : ''

    return (
      <Box key="s-baglam" flexDirection="column" gap="xs">
        {baslik(`${t('Bağlam')}${dolu === undefined ? '' : ` ${pct(dolu)}`}`, `${token}${claudeTag(usage)}`)}
        {cizgi(
          bolumEn,
          b ? kullanilan.map((c, i) => ({ oran: c.tokens / Math.max(1, b.max), renk: renk(i) })) : [{ oran: (dolu ?? 0) / 100, renk: RENK[tema].dolu }],
          `${t('Bağlam')} ${pct(dolu ?? 0)}`,
        )}
        {b ? (
          kullanilan.map((c, i) => kalem(`k-${c.name}`, t(categoryName(c.name)), fmtTokens(c.tokens), renk(i)))
        ) : (
          <Text dimColor>{tx('Döküm hesaplanıyor: yerel tahmindir, token harcamaz.', 'Working out the breakdown: a local estimate, it spends no tokens.')}</Text>
        )}
        {buyukler.length > 0 ? (
          <Text key="buyuk" dimColor size="footnote">
            {`${tx('En büyükler', 'Largest')}: ${buyukler.map(x => `${x.name} (${x.tur}, ${fmtTokens(x.tokens)})`).join(' · ')}`}
          </Text>
        ) : null}
        <Box flexDirection="row" gap="sm" alignItems="center" flexWrap="wrap">
          <Button
            key="ctx-refresh"
            label={b ? tx('Yenile', 'Refresh') : tx('Şimdi hesapla', 'Calculate now')}
            onPress={() => void refreshBreakdown($).catch(() => undefined)}
          />
          {b ? (
            <Text dimColor size="footnote">{`${modelLabel(b.model)} · ${saatYazisi(b.at)} · ${tx('kesin sayı için /context', 'run /context for the exact count')}`}</Text>
          ) : null}
        </Box>
      </Box>
    )
  }

  const hakBolumu = (): RenderElement => (
    <Box key="s-hak" flexDirection="column" gap="xs">
      {baslik(tx('Kalan hak', 'Limits left'))}
      {usage.limits.length === 0 ? <Text dimColor>{tx('Plan bilgisi henüz gelmedi.', 'No plan figures yet.')}</Text> : null}
      {usage.limits.map(l => {
        const kalan = kalanPct(l.pct)
        const f = limitForecast(usage, l.kind, now)?.f
        const az = kalan <= 15
        const yeni = resetIn(l.resetsAt, now)

        return (
          <Box key={`l-${l.kind}`} flexDirection="column" gap="xs">
            {kalem(`lk-${l.kind}`, limitLabel(l.kind), sec(`${pct(kalan)} kaldı`, `${pct(kalan)} left`, `noch ${pct(kalan)}`, `queda ${pct(kalan)}`, `reste ${pct(kalan)}`))}
            {cizgi(bolumEn, [{ oran: kalan / 100, renk: az ? '#B8322A' : RENK[tema].dolu }], `${limitLabel(l.kind)}: ${sec(`${pct(kalan)} kaldı`, `${pct(kalan)} left`, `noch ${pct(kalan)}`, `queda ${pct(kalan)}`, `reste ${pct(kalan)}`)}`)}
            <Text color={f?.tone === 'bad' ? RENK[tema].takilan : undefined} dimColor={f?.tone !== 'bad'} size="footnote">
              {[yeni ? sec(`${yeni} sonra yenilenir`, `Renews in ${yeni}`, `Erneuert in ${yeni}`, `Se renueva en ${yeni}`, `Renouvelé dans ${yeni}`) : '', f?.line ?? ''].filter(Boolean).join(' · ')}
            </Text>
          </Box>
        )
      })}
    </Box>
  )

  const maliyetBolumu = (): RenderElement => {
    const c = live.costs
    const kaynakAdi = (src?: 'kadran' | 'yerel' | 'motor'): string =>
      src === 'kadran' ? 'Kadran' : src === 'motor' ? tx('motor tahmini', 'engine estimate') : src === 'yerel' ? tx('yerel hesap', 'local count') : ''
    const satirlar: Array<[string, { usd?: number; src?: 'kadran' | 'yerel' | 'motor' }]> = [
      [tx('Bu sohbet', 'This chat'), c.chat],
      [tx('Bugün (tüm Claude)', 'Today (all Claude)'), c.today],
      [tx('Bu hafta', 'This week'), c.week],
      [tx('Bu ay', 'This month'), c.month],
    ]
    const since = c.weekStart > 0 ? yerel(c.weekStart).toISOString().slice(5, 10).split('-').reverse().join('.') : ''
    const uyari = RENK[tema].takilan

    return (
      <Box key="s-maliyet" flexDirection="column" gap="xs">
        {baslik(tx('Maliyet', 'Cost'), tx('API karşılığı, USD', 'API equivalent, USD'))}
        {satirlar.map(([ad, f]) => kalem(`c-${ad}`, ad, [usdText(f.usd), kaynakAdi(f.src)].filter(Boolean).join(' · ')))}
        <Text dimColor size="footnote">
          {tx(
            'Aynı tokenları API’den alsaydın ödeyeceğin liste fiyatı; aboneliğinde ödediğin ücret değildir.',
            'What the same tokens would cost at API list prices; not what your subscription charges.',
          )}
          {since ? sec(` Haftanın başlangıcı: ${since} ${saatYazisi(c.weekStart)}.`, ` The week counts from ${since} ${saatYazisi(c.weekStart)}.`, ` Die Woche zählt ab ${since} ${saatYazisi(c.weekStart)}.`, ` La semana cuenta desde ${since} ${saatYazisi(c.weekStart)}.`, ` La semaine compte depuis ${since} ${saatYazisi(c.weekStart)}.`) : ''}
        </Text>
        {c.scanning ? (
          <Text dimColor size="footnote">
            {tx('Günlükler taranıyor…', 'Scanning the logs…')}
          </Text>
        ) : null}
        {c.failed ? (
          <Text color={uyari} size="footnote">
            {tx(
              'Günlük taraması çalışmadı (Node.js gerekir): hafta ve sohbet değeri eksik olabilir; Kadran verisi varsa o gösterilir.',
              'The log scan did not run (it needs Node.js): the week and chat figures may be missing; Kadran data is shown where there is any.',
            )}
          </Text>
        ) : null}
        {c.estimated ? (
          <Text dimColor size="footnote">
            {tx('Bir modelin fiyatı tabloda yok: en yakın sürümün fiyatıyla tahmin edildi.', 'A model is not in the price table yet: priced like the nearest version.')}
          </Text>
        ) : null}
        {c.unknown > 0 ? (
          <Text color={uyari} size="footnote">
            {sec(
              `${fmtTokens(c.unknown)} token fiyatsız modele ait, sayıya katılmadı.`,
              `${fmtTokens(c.unknown)} tokens belong to a model with no price and are left out.`, `${fmtTokens(c.unknown)} Tokens gehören zu einem Modell ohne Preis und fehlen hier.`, `${fmtTokens(c.unknown)} tokens son de un modelo sin precio y no se cuentan.`, `${fmtTokens(c.unknown)} tokens viennent d’un modèle sans tarif et ne sont pas comptés.`,
            )}
          </Text>
        ) : null}
        <Box flexDirection="row" gap="sm" alignItems="center" flexWrap="wrap">
          <Button key="cost-refresh" label={tx('Yenile', 'Refresh')} onPress={() => void syncCosts($, true).catch(() => undefined)} />
          <Text dimColor size="footnote">{`${c.at > 0 ? `${saatYazisi(c.at)} · ` : ''}${tx('Fiyatlar', 'Prices')} ${PRICE_DATE}`}</Text>
        </Box>
      </Box>
    )
  }

  const sayaclar = async (): Promise<RenderElement> => {
    const bolumler = [await baglamBolumu(), hakBolumu(), maliyetBolumu()]
    if (o.duzen !== 'genis')
      return (
        <Box flexDirection="column" gap="lg">
          {bolumler}
        </Box>
      )

    return (
      <Box flexDirection="row" gap="xl" alignItems="flex-start">
        {bolumler.map((b, i) => (
          <Box key={`b-${i}`} flexDirection="column" width={Math.floor(bolumEn / HUCRE_X)} minWidth={0}>
            {b}
          </Box>
        ))}
      </Box>
    )
  }

  // —— yüzeyler ——

  const ustSatir = (
    <Box key="ust" flexDirection="row" gap="sm" alignItems="center" justifyContent="space-between" flexWrap="wrap">
      <Box flexDirection="row" gap="md" alignItems="center" flexWrap="wrap">
        {sekmeler}
        {o.duzen === 'orta' && sekme === 'ofis' ? ozetSatiri : null}
      </Box>
      {ayarDugmesi}
    </Box>
  )

  // terminal: aynı sıra, metin olarak
  if (!Svg) {
    return (
      <Box flexDirection="column" gap={1}>
        {gosteri}
        {ozetSatiri}
        {cagri}
        {sekme === 'ofis' ? (
          <Box key="liste" flexDirection="column">
            {sirali.map(w => (
              <Box key={`kisi-${w.id}`}>
                <Text color={durumRengi(durumOf(w, now), tema)} dimColor={durumOf(w, now) === 'bitti'} wrap="truncate-end">
                  {[adOf(w), modelVeEfor(w), sureOf(w, now), satir(w, now)].filter(Boolean).join(' · ')}
                </Text>
              </Box>
            ))}
          </Box>
        ) : (
          await sayaclar()
        )}
        {altSatir}
        {ustSatir}
        {ayarlar}
      </Box>
    )
  }

  if (sekme === 'sayac')
    return (
      <Box flexDirection="column" gap="sm">
        {ustSatir}
        {ayarlar}
        {gosteri}
        {await sayaclar()}
      </Box>
    )

  const hud = await present($, live, { width: o.sahneEn, fill: o.sahneBoy, theme: tema, motion: prefs.motion })
  const resim = <Svg source={hud.svg} alt={hud.alt} width={hud.width} height={hud.height} />
  const tepki = await read($, tepkiA)
  const suren = surenTepki(tepki, now)
  // dokunma katmanı: yalnız masaüstü uygulaması düğmenin içindeki resmi çizer; ötekiler adını yazardı
  const yer = yerlesimi()
  const dokunulur = e.surface === 'desktop' && yer !== undefined && yer.plan.W === hud.width
  const girdi: HudInput = { workers, usage, turn: live.turn, now, motion: prefs.motion, width: hud.width, fill: hud.height, ...(yer ? { bellek: yer } : {}) }
  const kirbacta = tepki.kirbac === 1
  const dokunmaKatmani = (): RenderElement[] => {
    if (!dokunulur || !yer) return []
    let alt = 0
    const cocuklar: RenderElement[] = []
    // tepki düğmelerin altındadır: aynı kişiye art arda dokunmayı engellemez
    let tepkide: Yama | undefined
    bolgeler(yer, girdi, kirbacta).forEach((satirdakiler, i) => {
      const [ilk] = satirdakiler as [Bolge]
      if (ilk.y > alt) cocuklar.push(<Svg key={`b${i}`} source={bosluk(1, ilk.y - alt)} alt=" " width={1} height={ilk.y - alt} />)
      alt = ilk.y + ilk.h
      let sag = 0
      const sira: RenderElement[] = []
      for (const b of satirdakiler) {
        if (b.x > sag) sira.push(<Svg key={`s${b.x}`} source={bosluk(b.x - sag, 1)} alt=" " width={b.x - sag} height={1} />)
        sag = b.x + b.w
        const son = suren?.hedef === b.hedef ? suren : undefined
        const y = son ? (tepkide = yama(girdi, yer, b, son, now, defter.yeni?.at === son.at)) : undefined
        const ad = kirbacta ? sec(`Kırbaçla: ${b.ad}`, `Crack the whip: ${b.ad}`, `Peitsche: ${b.ad}`, `Látigo: ${b.ad}`, `Fouet : ${b.ad}`) : sec(`Dokun: ${b.ad}`, `Poke: ${b.ad}`, `Anstupsen: ${b.ad}`, `Tocar: ${b.ad}`, `Toucher : ${b.ad}`)
        sira.push(
          <Button key={`dokun-${b.hedef}-${b.x}`} plain label={y ? `${b.ad}: ${y.soz}` : ad} onPress={() => void dokunus($, b.hedef, kirbacta ? 'kirbac' : b.kisi === undefined ? 'esya' : 'soz', b.adet, d => void bul($, surprizOf(d, b.ruh), d.at)).catch(() => undefined)}>
            <Svg source={bosluk(b.w, b.h)} alt={y ? y.soz : ad} width={b.w} height={b.h} />
          </Button>,
        )
      }
      cocuklar.push(
        <Box key={`r${i}`} flexDirection="row" gap={0} alignItems="flex-start">
          {sira}
        </Box>,
      )
    })

    const katman = (
      <Box key="dokun" position="absolute" top={0} left={0} flexDirection="column" gap={0}>
        {cocuklar}
      </Box>
    )

    return tepkide
      ? [
          <Box key="tepki" position="absolute" top={tepkide.y} left={tepkide.x}>
            <Svg source={tepkide.svg} alt={tepkide.soz} width={tepkide.w} height={tepkide.h} />
          </Box>,
          katman,
        ]
      : [katman]
  }
  const sahne = (
    <Box key="sahne" position="relative" flexDirection="column">
      {resim}
      {dokunulur && kirbacta ? (
        <Box key="kirbac-elde" position="absolute" top={0} left={0}>
          <Svg source={kirbacCercevesi(hud.width, hud.height)} alt={sec('Kırbaç elinde', 'You are holding the whip', 'Du hältst die Peitsche', 'Tienes el látigo', 'Tu tiens le fouet')} width={hud.width} height={hud.height} />
        </Box>
      ) : null}
      {dokunmaKatmani()}
    </Box>
  )
  const kalanSn = hizKalan(tepki, now)
  // gösteride çalışan uydurmadır: sohbete söylenecek bir şey yok
  const calisan = !live.gosteri && (live.turn.active || ozet.calisan > 0)
  const hizNotu = tepki.hizlan && kalanSn > 0 ? hizDurumu(tepki.hizlan.nasil) : ''
  // iki satır: üstteki oyundur, alttaki tek düğme sohbete yazar
  const oyunNotu = kirbacta
    ? sec('Kişiye ya da eşyaya tıkla. Şakadır, sohbete gitmez.', 'Click a person or a thing. Just a joke, nothing reaches the chat.', 'Klick auf Personen oder Dinge. Nur Spaß, nichts geht in den Chat.', 'Toca a alguien o algo. Es broma, no llega al chat.', 'Clique sur quelqu’un ou un objet. Pour rire, rien ne va au chat.')
    : sec('Odada her şeye dokunabilirsin; sohbete gitmez.', 'Poke anything in the room; nothing reaches the chat.', 'Tipp alles im Raum an; nichts geht in den Chat.', 'Toca lo que quieras; nada llega al chat.', 'Touche à tout dans la pièce ; rien ne va au chat.')
  const sohbetNotu = hizNotu
    || (live.gosteri
      ? sec('Gösteride kapalı: ekip uydurma.', 'Off during the demo: the team is made up.', 'In der Vorführung aus: Das Team ist erfunden.', 'Desactivado en la demostración: el equipo es ficticio.', 'Désactivé pendant la démo : l’équipe est fictive.')
      : calisan
        ? sec('Sohbete senin adına tek cümle yazar.', 'Writes one line to the chat in your name.', 'Schreibt in deinem Namen einen Satz in den Chat.', 'Escribe una frase en el chat en tu nombre.', 'Écrit une phrase au chat en ton nom.')
        : tx('Şu an çalışan yok.', 'Nobody is working right now.'))
  const araclar = (
    <Box key="araclar" flexDirection="column" gap="xs">
      {dokunulur ? (
        <Box key="oyun" flexDirection="row" gap="xs" alignItems="center" flexWrap="wrap">
          <Svg source={kirbacSimgesi(kirbacta)} alt={tx('Kırbaç', 'Whip')} width={24} height={24} />
          <Button key="kirbac" label={kirbacta ? tx('Kırbacı bırak', 'Put the whip back') : tx('Kırbacı al', 'Take the whip')} variant={kirbacta ? 'primary' : 'secondary'} onPress={() => void kirbacDegis($).catch(() => undefined)} />
          <Text dimColor={!kirbacta} color={kirbacta ? RENK[tema].bekleyen : undefined} size="footnote">
            {oyunNotu}
          </Text>
        </Box>
      ) : null}
      <Box key="sohbet" flexDirection="row" gap="xs" alignItems="center" flexWrap="wrap">
        <Svg source={sohbetSimgesi(tema === 'dark')} alt={sec('Sohbete yazar', 'Writes to the chat', 'Schreibt in den Chat', 'Escribe en el chat', 'Écrit au chat')} width={24} height={24} />
        <Button key="hizlan" label={tx('Daha hızlı ol de', 'Tell it to hurry')} variant="secondary" dimColor={!calisan || kalanSn > 0} onPress={() => (calisan ? void hizlandir($).catch(() => undefined) : undefined)} />
        <Text dimColor size="footnote">
          {sohbetNotu}
        </Text>
      </Box>
    </Box>
  )
  if (o.duzen === 'genis')
    return (
      <Box flexDirection="row" gap={ARALIK} alignItems="flex-start">
        <Box flexDirection="column" flexShrink={0}>
          {sahne}
        </Box>
        <Box flexDirection="column" gap="sm" width={SUTUN} flexShrink={0}>
          {ustSatir}
          {ayarlar}
          {gosteri}
          {ozetSatiri}
          {cagri}
          {araclar}
          {listeSutunu(gorunen, 'liste')}
          {bitenSatiri}
          {altSatir}
        </Box>
      </Box>
    )

  const yari = Math.ceil(gorunen.length / 2)

  return (
    <Box flexDirection="column" gap="sm">
      {ustSatir}
      {ayarlar}
      {gosteri}
      {o.duzen === 'dar' ? ozetSatiri : null}
      {cagri}
      {sahne}
      {araclar}
      {o.duzen === 'dar' ? (
        listeSutunu(gorunen, 'liste')
      ) : (
        <Box key="liste" flexDirection="row" justifyContent="space-between" alignItems="flex-start">
          {listeSutunu(gorunen.slice(0, yari), 'sol', '49%')}
          {listeSutunu(gorunen.slice(yari), 'sag', '49%')}
        </Box>
      )}
      {bitenSatiri}
      {altSatir}
    </Box>
  )
}
