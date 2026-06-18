export interface Member {
  id: number
  name: string
  generation: number
  gender: string
  born: number | null
  died: number | null
  deceased: boolean
  spouse_id: number | null
  married_in: boolean
  code: string
  photo_key: string | null
  photo_url: string | null
  x: number | null
  y: number | null
  parent_ids: number[]
  children_ids: number[]
}

export interface AgeBand {
  id: number
  label: string
  min_age: number
  share: number
}

export interface BillItem {
  id: number
  category: string
  amount: number
}

export interface Sponsor {
  id: number
  name: string
  amount: number
}

export interface AttendanceEntry {
  member_id: number
  present: boolean
}

export interface Event {
  id: number
  name: string
  date_display: string
  date_from: string | null
  date_to: string | null
  location: string
  cost: number
  share_type: string
  age_bands: AgeBand[]
  bill_items: BillItem[]
  sponsors: Sponsor[]
  attendance: AttendanceEntry[]
  media_count: number
  photo_count: number
  video_count: number
}

export interface BillingRow {
  tier: string
  count: number
  each: number
  total: number
  note: string
  bar_color: string
}

export interface BillingResult {
  total_cost: number
  net_cost: number
  per_share: number
  per_share_label: string
  mode_note: string
  total_shares: number
  rows: BillingRow[]
}

export interface Album {
  id: number
  name: string
  type: string
  date_display: string
  photo_count: number
  photos?: Photo[]
}

export interface Photo {
  id: number
  album_id: number
  object_key: string
  caption: string | null
  kind: string
  url: string
  tag_member_ids: number[]
}

export interface Announcement {
  id: number
  title: string
  body: string
  author: string
  pinned: boolean
  created_at: string
}

export interface Draw {
  id: number
  draw_type: string
  pool: string
  winner_label: string
  created_at: string
}

export interface FamilySettings {
  id: number
  family_name: string
  code_prefix: string
}
