import { STAT_ICON_FILES } from './constants.js'
import releaseGroups from './data/character-releases.json' with { type: 'json' }
import { characterIndex, echoIndex, indexEncore, validEncoreId, visibleCharacters, weaponIndex } from './encore-catalog.js'

// Único punto de contacto con la API de encore.moe. Si el formato cambia, se ajusta aquí.
const BASE = "https://api-v2.encore.moe/api";
const ORIGIN = "https://api-v2.encore.moe";
const LANG = "es";
const LILY_ID = 1512;
const releaseDates = new Map(
  Object.entries(releaseGroups).flatMap(([date, ids]) => ids.map((id, position) => [id, { date, position }])),
);

async function fetchJson(path, lang = LANG, signal, cache) {
  const res = await fetch(`${BASE}/${lang}${path}`, { signal, cache });
  if (!res.ok)
    throw new Error(`La API respondió ${res.status} en ${lang}${path}`);
  return res.json();
}

let gameVersionRequest
export function getGameVersion() {
  if (!gameVersionRequest) {
    gameVersionRequest = fetchJson('/new?ver=cur&v=Release')
      .then((data) => {
        const version = data?.[0]?.GameVer
        if (typeof version !== 'string' || !/^\d+\.\d+(?:\.\d+)?$/.test(version)) {
          throw new Error('Encore no devolvió una versión del juego válida')
        }
        return version.replace(/^(\d+\.\d+)\.0$/, '$1')
      })
      .catch((error) => {
        gameVersionRequest = undefined
        throw error
      })
  }
  return gameVersionRequest
}

// Las rutas de imagen del listado vienen sin dominio.
// Iconos de stat (carpeta IconAttribute), los mismos que traen las armas y las Properties del personaje.

export function statIconUrl(key) {
  const file = STAT_ICON_FILES[key];
  return file
    ? `${ORIGIN}/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconAttribute/${file}.webp`
    : "";
}

export function assetUrl(path) {
  if (!path) return "";
  return path.startsWith("http")
    ? path
    : `${ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;
}

// Nombre en inglés -> texto para la URL del arte: minúsculas, solo letras y números.
// Caché en memoria de la sesión; el listado se pide en es (datos) y en en (nombre para derivar el arte).
let spanishList
let listPromise

export function readEditorCharacters(signal) {
  return fetchJson('/character', LANG, signal, 'no-cache').then((data) => data?.roleList)
}

export function sortCharacters(characters) {
  return characters.sort((a, b) => {
    const first = releaseDates.get(a.Id)
    const second = releaseDates.get(b.Id)
    const byDate = (second?.date ?? '').localeCompare(first?.date ?? '')
    return byDate || (first && second ? first.position - second.position : a.Id - b.Id)
  })
}

export function getSpanishCharacters() {
  spanishList ??= fetchJson('/character').then(({ roleList }) => {
    const index = characterIndex(roleList)
    return sortCharacters(visibleCharacters(index).map((character) => ({
      ...character, referenceWeaponType: index.types.get(character.Id),
    })))
  }).catch((error) => {
    spanishList = undefined
    throw error
  })
  return spanishList
}

export function getCharacters() {
  listPromise ??= Promise.all([
    getSpanishCharacters(),
    fetchJson('/character', 'en').then((data) => data.roleList ?? []).catch(() => []),
  ]).then(([list, english]) => {
    const { items } = indexEncore(english, { keepFirst: true })
    return list.map((character) => {
      const name = items.get(character.Id)?.Name
      return { ...character, EnName: typeof name === 'string' ? name : '' }
    })
  }).catch((error) => {
    listPromise = undefined
    throw error
  })
  return listPromise
}

// Caché de 24 h de rutas de Encore e iconos. Las rutas de arte caducan por entrada.
const STORE_KEY = "wuwa-builds:cache";
const STORE_TTL = 24 * 60 * 60 * 1000;
let store = null;
let dirty = false;

function readStore() {
  if (store) return store;
  store = { elements: {}, art: {}, portrait: {}, items: {}, at: Date.now() };
  try {
    localStorage.removeItem("wuwa-builds:art"); // caché anterior, de otro formato
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) ?? "null");
    if (raw?.data) {
      const legacyIsFresh = Date.now() - raw.t < STORE_TTL
      store = {
        elements: legacyIsFresh ? raw.data.elements ?? {} : {},
        art: Object.fromEntries(Object.entries(raw.data.art ?? {}).flatMap(([id, entry]) => {
          const value = typeof entry === 'string' ? { url: entry, at: raw.t } : entry
          return value?.url && Date.now() - value.at < STORE_TTL ? [[id, value]] : []
        })),
        portrait: legacyIsFresh ? raw.data.portrait ?? {} : {},
        items: legacyIsFresh ? raw.data.items ?? {} : {},
        at: legacyIsFresh ? raw.t : Date.now(),
      };
    }
  } catch {
    // almacenamiento bloqueado o dañado: la app sigue sin caché
  }
  return store;
}

function writeStore() {
  if (!dirty) return;
  dirty = false;
  try {
    localStorage.setItem(
      STORE_KEY,
      JSON.stringify({ t: store.at, data: store }),
    );
  } catch {
    // sin almacenamiento disponible
  }
}

// El detalle pesa mucho (~340 KB): se pide solo cuando hace falta y se recuerda en memoria.
const detailCache = new Map();
function getDetailInfo(id) {
  if (!detailCache.has(id)) {
    // Lily ya tiene sus recursos definitivos en Release. Beta conserva los de Ciaccona.
    const version = id === LILY_ID ? "" : "?v=Beta";
    const promise = fetchJson(`/character/${id}${version}`)
      .then((d) => ({
        art: assetUrl(d.FormationRoleCard || d.Skins?.[0]?.FormationRoleCard),
        artReadAt: Date.now(),
        // Cuerpo completo (2048×2032); en algunos personajes el archivo no existe
        portrait: d.RolePortrait || "",
        elementIcon: d.ElementIcon || "",
        // Solo Key y Value (el resto del detalle pesa mucho y no se usa en materiales).
        breaches: (d.Breaches ?? []).map((b) => ({
          level: b.BreachLevel,
          max: b.MaxLevel,
          items: (b.Items ?? []).map(({ Key, Value }) => ({ Key, Value })),
        })),
        skillTree: (d.SkillTree ?? []).map((n) => ({
          title: n.PropertyNodeTitle,
          desc: n.PropertyNodeDescribe,
          consume: (n.Consume ?? []).map(({ Key, Value }) => ({ Key, Value })),
        })),
        // Stats base para la Guía: GrowthValues = [{ growthId, level, value }] (minúscula); el último es el nv. 90.
        // BaseValue de CRIT viene sin escalar (500 = 5 %), por eso solo es respaldo.
        stats: (d.Properties ?? []).slice(0, 5).map((p) => {
          const last = Array.isArray(p.GrowthValues)
            ? p.GrowthValues.at(-1)
            : undefined;
          const v =
            last && typeof last === "object"
              ? (last.value ?? last.Value)
              : last;
          const icon = !p.Icon
            ? ""
            : p.Icon.startsWith("http")
              ? p.Icon
              : `${ORIGIN}/resource/Data${p.Icon.replace(/\.[^./]+$/, "")}.webp`;
          return { name: p.Name, icon, value: formatStat(v ?? p.BaseValue) };
        }),
        // Ficha ampliada: descripción, tags, Forte (Basic Mechanics) y modos de resonancia; todo opcional.
        intro: d.Introduction?.Content ?? "",
        tags: (d.Tags ?? [])
          .filter((t) => t?.TagName)
          .map((t) => ({
            name: t.TagName,
            desc: t.TagDesc ?? "",
            icon: t.TagIcon
              ? t.TagIcon.startsWith("http")
                ? t.TagIcon
                : `${ORIGIN}/resource/Data${t.TagIcon}`
              : "",
          })),
        forte: (() => {
          const f = d.SkillInputs?.[0];
          const texts = (list) =>
            (Array.isArray(list) ? list : [])
              .map((x) =>
                typeof x === "string" ? x : (x?.Desc ?? x?.Content ?? ""),
              )
              .filter(Boolean);
          return {
            general: texts(f?.SkillDescList),
            details: texts(f?.DescList),
            images: (Array.isArray(f?.IconList) ? f.IconList : [])
              .filter((url) => typeof url === "string" && url.trim())
              .map((url) =>
                id === 1312
                  ? url.replace(/\/T_RoleSkillTreeSuoming(?=[123]\.webp$)/, "/T_RoleSkillTreeSuoMing")
                  : url,
              ),
          };
        })(),
        modes: (d.SkillBranches ?? [])
          .filter((m) => m?.Name)
          .map((m) => ({
            id: m.Id,
            name: m.Name,
            icon: m.Icon ? assetUrl(m.Icon) : "",
            desc: m.Desc ?? "",
            isDefault: Boolean(m.IsDefault),
          })),
        // Subir habilidades: Skills[].Consumes = [{ SkillId: nivel, Consume[] }].
        skills: (d.Skills ?? []).map((s) => ({
          name: s.SkillName,
          icon: s.Icon ? assetUrl(s.Icon) : "",
          type: s.SkillType,
          levels: (s.Consumes ?? []).map((c) => ({
            level: c.SkillId,
            items: (c.Consume ?? []).map(({ Key, Value }) => ({ Key, Value })),
          })),
        })),
      }))
      .catch((err) => {
        detailCache.delete(id);
        throw err;
      });
    detailCache.set(id, promise);
  }
  return detailCache.get(id);
}

// Retrato de cuerpo completo (puede no existir); sale del mismo detalle, en caché.
// El API trae para el Errante Electro (1309) el retrato de otro personaje: se usa el del Errante
// Espectro (1501), que es el mismo modelo masculino.
const PORTRAIT_FROM = { 1309: 1501 };
export function getCharacterPortrait(id) {
  return getDetailInfo(PORTRAIT_FROM[id] ?? id).then((info) =>
    assetUrl(info.portrait),
  );
}

// Retratos de 13 personajes cuya ruta del API da 404: nombre de archivo verificado (ojo con las mayúsculas).
const PORTRAIT_DIR =
  "https://api-v2.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/PixActivity/";
const PORTRAIT_FILES = {
  1312: "T_ActivityRoleSuoMing.webp",
  1212: "T_ActivityRoleJingRan.webp",
  1413: "T_ActivityRoleQingXiao.webp",
  1110: "T_ActivityRoleSuiSui.webp",
  1610: "T_ActivityRoleXuanLing.webp",
  1108: "T_ActivityRoleFeiXue.webp",
  1511: "T_ActivityRoleLuXi.webp",
  1308: "T_ActivityRoleLiBeiKa.webp",
  1109: "T_ActivityRoleLuoSeLa.webp",
  1211: "T_ActivityRoleDaNiYa.webp",
  1208: "T_ActivityRoleJiabeilina.webp",
  1410: "T_ActivityRoleyounuo.webp",
  1306: "T_ActivityRoleaogusita.webp",
};

// Retrato recordado (24 h, junto al resto de la caché): la URL, '-' si no hay retrato, undefined si no se sabe.
// Los 13 de la lista de arriba usan siempre su ruta verificada (ignora lo recordado antes).
export function knownPortrait(id) {
  if (id === LILY_ID) {
    const known = readStore().portrait[id];
    return known?.endsWith("/T_ActivityRoleLili.webp") ? known : undefined;
  }
  const file = PORTRAIT_FILES[id];
  return file ? PORTRAIT_DIR + file : readStore().portrait[id];
}

export function rememberPortrait(id, url) {
  readStore().portrait[id] = url || "-";
  dirty = true;
  writeStore();
}

// Ficha de la Guía: stats, habilidades, descripción, tags, Forte y modos (mismo detalle, en caché).
export function getCharacterGuide(id) {
  return getDetailInfo(id).then(
    ({ stats, skills, intro, tags, forte, modes }) => ({
      stats,
      skills,
      intro,
      tags,
      forte,
      modes,
    }),
  );
}

// Texto del API con etiquetas (<br>, <span>, <color=…>, <b>): devuelve segmentos { text, hl } sin etiquetas.
export function parseRichText(html) {
  if (!html) return [];
  const s = String(html).replace(/<br\s*\/?>/gi, "\n");
  const clean = (t) => t.replace(/<[^>]+>/g, "");
  const parts = [];
  let last = 0;
  for (const m of s.matchAll(/<(span|color|b)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    if (m.index > last)
      parts.push({ text: clean(s.slice(last, m.index)), hl: false });
    parts.push({ text: clean(m[2]), hl: true });
    last = m.index + m[0].length;
  }
  if (last < s.length) parts.push({ text: clean(s.slice(last)), hl: false });
  return parts.filter((p) => p.text);
}

// Materiales de ascensión, nodos de talento y niveles de habilidad del personaje (salen del mismo detalle, en caché).
export function getCharacterMaterials(id) {
  return getDetailInfo(id).then(({ breaches, skillTree, skills }) => ({
    breaches,
    skillTree,
    skills,
  }));
}

// Detalle de arma: /weapon/{id}, una sola petición para materiales y stats (en caché de sesión).
// Breaches[{ Level, LevelLimit, GoldConsume, Items[] }]: las monedas van en GoldConsume (se devuelven como Key 2).
// Properties[0] = stat principal y Properties[1] = secundaria: { Name, Icon, GrowthValues[{ Level, Value }] }.
const weaponDetailCache = new Map();

// Valor al nivel máximo (último de GrowthValues): "587.50" -> "587", "24.30%" -> "24,3 %".
function formatStat(value) {
  const n = parseFloat(value);
  if (Number.isNaN(n)) return String(value ?? "");
  return String(value).includes("%")
    ? `${n.toLocaleString("es", { maximumFractionDigits: 1 })} %`
    : Math.round(n).toLocaleString("es");
}

// Desc trae HTML con grupos "a/b/c/d/e" para los refinamientos 1 a 5.
function parseWeaponDesc(html) {
  if (!html) return [];
  const clean = html.replace(/<br\s*\/?>/gi, "\n");
  const parts = [];
  let last = 0;
  for (const m of clean.matchAll(/<span[^>]*>([\s\S]*?)<\/span>/gi)) {
    const before = clean.slice(last, m.index).replace(/<[^>]+>/g, "");
    if (before) parts.push({ text: before, hl: false });
    const value = m[1].replace(/<[^>]+>/g, '')
    const values = value.split('/')
    parts.push({
      text: value,
      hl: true,
      ...(values.length === 5 ? { values } : {}),
    })
    last = m.index + m[0].length;
  }
  const rest = clean.slice(last).replace(/<[^>]+>/g, "");
  if (rest) parts.push({ text: rest, hl: false });
  return parts;
}

export function getWeaponDetail(id) {
  if (!weaponDetailCache.has(id)) {
    const promise = fetchJson(`/weapon/${id}`)
      .then((d) => ({
        passive: d.ResonName ?? "",
        desc: parseWeaponDesc(d.Desc),
        breaches: (d.Breaches ?? []).map((b) => {
          const items = (b.Items ?? []).map(({ Key, Value }) => ({
            Key,
            Value,
          }));
          if (b.GoldConsume > 0) items.push({ Key: 2, Value: b.GoldConsume });
          return { level: b.Level, max: b.LevelLimit, items };
        }),
        stats: (d.Properties ?? []).slice(0, 2).map((p) => {
          const last = (p.GrowthValues ?? []).at(-1);
          // Encore devuelve UiResources para algunos iconos de PS, pero la ruta distingue mayúsculas.
          const icon = p.Icon
            ? `${ORIGIN}/resource/Data${p.Icon.replace('/UiResources/', '/UIResources/').replace(/\.[^./]+$/, '')}.webp`
            : ''
          return {
            name: p.Name,
            icon,
            value: formatStat(last?.Value ?? p.BaseValue),
            level: last?.Level,
          };
        }),
      }))
      .catch((err) => {
        weaponDetailCache.delete(id);
        throw err;
      });
    weaponDetailCache.set(id, promise);
  }
  return weaponDetailCache.get(id);
}

export function getWeaponMaterials(id) {
  return getWeaponDetail(id).then((d) => d.breaches);
}

export function getWeaponStats(id) {
  return getWeaponDetail(id).then((d) => d.stats);
}

// Nombre e icono de cada material (/item/{id}); concurrencia limitada y caché en memoria.
const itemCache = new Map();

// Los nombres e iconos ya vistos se guardan en la caché de 24 h (se escribe una vez, con una pequeña espera).
let saveTimer = null;
function saveItem(id, item) {
  readStore().items[id] = item;
  dirty = true;
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    writeStore();
  }, 300);
}

function fetchItem(id) {
  return fetchJson(`/item/${id}`)
    .then((d) => {
      const item = {
        name: d.Name || `Material #${id}`,
        icon: d.Icon || "",
        quality: d.QualityId ?? 0,
      };
      if (d.Name) saveItem(id, item);
      return item;
    })
    .catch(() => {
      itemCache.delete(id);
      return { name: `Material #${id}`, icon: "" };
    });
}

export async function getItems(ids) {
  const saved = readStore().items;
  for (const id of ids) {
    // Los guardados sin rareza (versión anterior) se vuelven a pedir.
    if (!itemCache.has(id) && saved[id]?.quality !== undefined)
      itemCache.set(id, Promise.resolve(saved[id]));
  }
  const queue = [...new Set(ids)].filter((id) => !itemCache.has(id));
  const worker = async () => {
    while (queue.length) {
      const id = queue.shift();
      const promise = fetchItem(id);
      itemCache.set(id, promise);
      await promise;
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, queue.length) }, worker));
  const pairs = await Promise.all(
    ids.map((id) =>
      (itemCache.get(id) ?? fetchItem(id)).then((it) => [id, it]),
    ),
  );
  return new Map(pairs);
}

// Armas y sets de ecos para las builds: se piden una vez por sesión, solo al abrir una página con
// build, y se indexan por Id.
let weaponCatalog
let weaponsPromise
const fetchWeaponCatalog = () => fetchJson('/weapon').then((data) => weaponIndex(data.weapons))

export function getWeaponCatalog({ refresh = false } = {}) {
  if (refresh) return fetchWeaponCatalog()
  weaponCatalog ??= fetchWeaponCatalog().catch((error) => {
    weaponCatalog = undefined
    throw error
  })
  return weaponCatalog
}

export function getWeapons() {
  weaponsPromise ??= getWeaponCatalog().then(({ items }) => items).catch((error) => {
    weaponsPromise = undefined
    throw error
  })
  return weaponsPromise
}

// Los sets (FetterGroups) vienen dentro de cada eco; se juntan por Id del set. Los ecos se indexan por Id.
let echoPromise = null;
const fetchEchoCatalog = () => fetchJson('/echo').then((data) => echoIndex(data.Echo))

export function getEchoData({ refresh = false } = {}) {
  if (refresh) return fetchEchoCatalog()
  if (!echoPromise) {
    echoPromise = fetchEchoCatalog()
      .catch((err) => {
        echoPromise = null;
        throw err;
      });
  }
  return echoPromise;
}

export async function getPublicationReferences({ weapons, echoes }) {
  const signal = AbortSignal.timeout(3500)
  const [people, arms, sonata] = await Promise.allSettled([
    fetchJson('/character', LANG, signal).then((data) => characterIndex(data.roleList)),
    weapons && fetchJson('/weapon', LANG, signal).then((data) => weaponIndex(data.weapons)),
    echoes && fetchJson('/echo', LANG, signal).then((data) => echoIndex(data.Echo)),
  ])
  return { people: people.value, arms: arms.value, sonata: sonata.value }
}

// Archivos de Encore verificados. Los personajes sin entrada se resuelven por ID en la API.
const CARD_ART_DIRECTORY = '/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconRolePile/'
const VERIFIED_CARD_ART = new Map([
  [1512, 'Lili'],
  [1212, 'jingran'],
  [1413, 'qingxiao'],
  [1312, 'SuoMing'],
  [1311, 'Xin'],
  [1110, 'SuiSui'],
  [1309, 'zhujuenan'],
  [1610, 'XuanLing'],
  [1109, 'luosela'],
  [1308, 'LiBeiKa'],
  [1511, 'luxi'],
  [1211, 'daniya'],
  [1108, 'FeiXue'],
  [1412, 'xigelika'],
  [1510, 'Luhesi'],
  [1210, 'Aimisi'],
  [1209, 'Moning'],
  [1509, 'Linnai'],
  [1307, 'Buling'],
  [1508, 'Qianxiao'],
  [1411, 'Qiuyuan'],
  [1208, 'jiabeilina'],
  [1410, 'younuo'],
  [1306, 'aogusita'],
  [1608, 'fuluoluo'],
  [1409, 'katixiya'],
  [1407, 'xiakong'],
  [1207, 'lupa'],
])
const FAILED_CARD_ART_TTL = 15 * 60 * 1000
const failedCardArt = new Map()

function cardArtFailed(url) {
  return Date.now() - failedCardArt.get(url) < FAILED_CARD_ART_TTL
}

export function resolveCardArt(id) {
  const entry = readStore().art[id]
  const verified = VERIFIED_CARD_ART.get(id)
  const url = entry && Date.now() - entry.at < STORE_TTL
    ? entry.url
    : verified && `${ORIGIN}${CARD_ART_DIRECTORY}T_IconRole_Pile_${verified}_UI.webp`
  if (url && !cardArtFailed(url)) return Promise.resolve(url)
  return getDetailInfo(id).then(({ art }) => art && !cardArtFailed(art) ? art : '').catch(() => '')
}

export function rememberCardArt(id, url) {
  const cache = readStore()
  const entry = cache.art[id]
  if (entry?.url === url && Date.now() - entry.at < STORE_TTL) return
  failedCardArt.delete(url)
  cache.art[id] = { url, at: Date.now() }
  dirty = true
  writeStore()
}

export function recoverCardArt(id, url) {
  const alreadyFailed = cardArtFailed(url)
  failedCardArt.set(url, Date.now())
  const cache = readStore()
  if (cache.art[id]?.url === url) {
    delete cache.art[id]
    dirty = true
    writeStore()
  }

  const previous = detailCache.get(id)
  if (!previous) return resolveCardArt(id)
  return previous.then(({ art, artReadAt }) => {
    // Una respuesta recién recibida ya confirma la ruta que Encore conoce.
    if (art === url && Date.now() - artReadAt > 60 * 1000 && !alreadyFailed && detailCache.get(id) === previous) {
      detailCache.delete(id)
    }
    return resolveCardArt(id)
  }).catch(() => resolveCardArt(id))
}

// El icono de arma sale del listado (coincide con el del detalle).
export function weaponIconUrl(character) {
  const icon = character.WeaponType?.Icon;
  if (!icon) return "";
  return `${ORIGIN}/resource/Data${icon.startsWith("/") ? "" : "/"}${icon}.webp`;
}

const ELEMENT_ICON_DIRECTORY = '/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconElementRound/'
const ELEMENT_ICONS = new Map([
  [1, 'T_IconElementIce1_UI.webp'],
  [2, 'T_IconElementFire1_UI.webp'],
  [3, 'T_IconElementThunder1_UI.webp'],
  [4, 'T_IconElementWind1_UI.webp'],
  [5, 'T_IconElementLight1_UI.webp'],
  [6, 'T_IconElementDark1_UI.webp'],
])

// Los glifos verificados se resuelven sin descargar el detalle del personaje.
export function loadElementIcons(list, onElementIcon) {
  const cache = readStore()
  const firsts = new Map()
  for (const { Id, Element } of list) {
    const elementId = Element?.Id
    if (!validEncoreId(elementId) || firsts.has(elementId)) continue
    if (ELEMENT_ICONS.has(elementId) || cache.elements[elementId] || validEncoreId(Id)) {
      firsts.set(elementId, Id)
    }
  }
  for (const [elementId, id] of firsts) {
    const knownIcon = ELEMENT_ICONS.get(elementId)
    if (knownIcon) {
      onElementIcon(elementId, `${ORIGIN}${ELEMENT_ICON_DIRECTORY}${knownIcon}`)
      continue
    }
    if (cache.elements[elementId]) {
      onElementIcon(elementId, cache.elements[elementId])
      continue
    }
    getDetailInfo(id).then(({ elementIcon }) => {
      if (!elementIcon) return
      cache.elements[elementId] = elementIcon
      dirty = true
      writeStore()
      onElementIcon(elementId, elementIcon)
    }).catch(() => {})
  }
}

// Nombre del pasivo y descripción del efecto en refinamiento 1.
export function getWeaponDesc(id) {
  return getWeaponDetail(id).then((d) => ({
    passive: d.passive,
    desc: d.desc.map(({ text, hl }) => ({ text: hl ? text.split('/')[0] : text, hl })),
  }));
}
