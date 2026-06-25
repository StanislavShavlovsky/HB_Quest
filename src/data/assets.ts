/** Public files from /public — works locally and on GitHub Pages (/HB_Quest/). */
export function publicUrl(path: string): string {
  const clean = path.startsWith('/') ? path.slice(1) : path
  return `${import.meta.env.BASE_URL}${clean}`
}

export const AUDIO = {
  ambientA: publicUrl('audio/begstvo-ot-realnosti-2-7d7f79.mp3'),
  ambientB: publicUrl('audio/echoes-of-the-forsaken_87946.mp3'),
  timeGame: publicUrl('audio/Trek k igre na vrenya.mp3'),
  boss: publicUrl('audio/BossFight.mp3'),
  gallery: publicUrl('audio/musik for gallery.mp3'),
  congrats: publicUrl('audio/musik for posdravleniy.mp3'),
  rhythm: publicUrl('audio/rhythm-track.mp3'),
} as const

export type AudioTrack = keyof typeof AUDIO | 'none'

export const PORTRAITS = {
  nikita: publicUrl('assets/Nikita.jpg'),
  vika: publicUrl('assets/Vika.jpg'),
  stas: publicUrl('assets/Stas.jpg'),
  polina: publicUrl('assets/Polina.jpg'),
  'egor-m': publicUrl('assets/Yahor M.jpg'),
  egor: publicUrl('assets/Yahor.jpg'),
  sergey: publicUrl('assets/Sergay.jpg'),
  masha: publicUrl('assets/Masha.jpg'),
  andrey: publicUrl('assets/Andrey.jpg'),
  villain: publicUrl('assets/villian.jpg'),
  unknown: publicUrl('assets/villian.jpg'),
} as const

export type PortraitId = keyof typeof PORTRAITS

export const GALLERY_PHOTOS = [
  publicUrl('assets/Nikita_gallery/5195128098796541423.jpg'),
  publicUrl('assets/Nikita_gallery/5195128098796541425.jpg'),
  publicUrl('assets/Nikita_gallery/5195128098796541428.jpg'),
  publicUrl('assets/Nikita_gallery/5195128098796541429.jpg'),
  publicUrl('assets/Nikita_gallery/5195128098796541430.jpg'),
  publicUrl('assets/Nikita_gallery/5195128098796541577.jpg'),
  publicUrl('assets/Nikita_gallery/5195128098796541580.jpg'),
  publicUrl('assets/Nikita_gallery/5195128098796541581.jpg'),
  publicUrl('assets/Nikita_gallery/5312158578858728393.jpg'),
  publicUrl('assets/Nikita_gallery/5312158578858728394.jpg'),
  publicUrl('assets/Nikita_gallery/5312158578858728395.jpg'),
  publicUrl('assets/Nikita_gallery/5312158578858728396.jpg'),
  publicUrl('assets/Nikita_gallery/5312158578858728397.jpg'),
  publicUrl('assets/Nikita_gallery/5312158578858728398.jpg'),
  publicUrl('assets/Nikita_gallery/5312158578858728399.jpg'),
  publicUrl('assets/Nikita_gallery/5312158578858728400.jpg'),
  publicUrl('assets/Nikita_gallery/5312158578858728401.jpg'),
  publicUrl('assets/Nikita_gallery/5316696473799956585.jpg'),
  publicUrl('assets/Nikita_gallery/5319145876468996826.jpg'),
  publicUrl('assets/Nikita_gallery/5319145876468996830.jpg'),
  publicUrl('assets/Nikita_gallery/IMG_20260213_190450_178.jpg'),
  publicUrl('assets/Nikita_gallery/IMG_20260213_190450_680.jpg'),
  publicUrl('assets/Nikita_gallery/IMG_20260213_190452_608.jpg'),
  publicUrl('assets/Nikita_gallery/IMG_20260213_190453_076.jpg'),
]

export const GALLERY_VIDEO = publicUrl('assets/Nikita_gallery/IMG_4094.MOV')

export const SCENE_MUSIC: Record<string, AudioTrack> = {
  menu: 'ambientA',
  prelude_intro: 'ambientB',
  prelude_log: 'ambientB',
  vault_intro: 'ambientB',
  vault_hack: 'timeGame',
  vault_after: 'ambientB',
  calendar_intro: 'ambientB',
  date_steal: 'timeGame',
  theft_echo: 'ambientB',
  prologue: 'ambientA',
  vika_chat: 'ambientA',
  escape_intro: 'ambientB',
  escape_game: 'timeGame',
  escape_after_chat: 'ambientA',
  signal_intro: 'ambientB',
  signal_game: 'ambientB',
  signal_after_chat: 'ambientA',
  local_chat: 'ambientA',
  clash_game: 'ambientB',
  clash_after_chat: 'ambientA',
  andrey_chat: 'ambientA',
  tank_game: 'ambientB',
  tank_after_chat: 'ambientA',
  corridor_intro: 'ambientB',
  platformer_game: 'ambientA',
  platformer_after_chat: 'ambientB',
  memory_game: 'ambientA',
  memory_after_chat: 'ambientB',
  gallery: 'gallery',
  gallery_after_chat: 'ambientA',
  distant_chat: 'ambientB',
  final_boss: 'boss',
  boss_victory_chat: 'ambientA',
  rhythm_intro: 'ambientB',
  rhythm_game: 'none',
  congratulations: 'congrats',
}
