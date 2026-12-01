"use client"

import { useRef, useState, useTransition } from "react"
import { ArrowDown, ArrowUp, LayoutPanelLeft, LoaderCircle, Plus, RectangleHorizontal, Trash2, UploadCloud, X } from "lucide-react"
import { toast } from "sonner"

import { saveHomeCustomSectionsAction } from "@/app/actions/home-sections"
import { BannerMediaPreview } from "@/components/admin-dashboard/banner-media-preview"
import {
  BANNER_IMAGE_CONTENT_TYPES,
  BANNER_VIDEO_CONTENT_TYPES,
  MAX_BANNER_IMAGE_BYTES,
  MAX_BANNER_VIDEO_BYTES,
  isBannerVideoContentType,
} from "@/lib/banner-media"
import {
  HOME_SECTION_LAYOUTS,
  HOME_SLOTS,
  emptyTile,
  isSectionLive,
  tilesForLayout,
  type HomeCustomSection,
  type HomeSectionLayout,
  type HomeSectionTile,
  type HomeSlot,
} from "@/lib/home-sections"
import { prepareUploadFile } from "@/lib/upload-file"

const MEDIA_ACCEPT = [...BANNER_IMAGE_CONTENT_TYPES, ...BANNER_VIDEO_CONTENT_TYPES].join(",")
const fieldClass =
  "h-8 w-full rounded-lg border border-neutral-200 bg-white px-2.5 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-black focus:outline-none"

/** Uploads one image or video to banner storage and returns its public URL. */
async function uploadMedia(picked: File): Promise<string> {
  const prepared = await prepareUploadFile(picked)
  if (!prepared.file) throw new Error(prepared.error)
  const file = prepared.file

  const isVideo = isBannerVideoContentType(file.type)
  const isImage = (BANNER_IMAGE_CONTENT_TYPES as readonly string[]).includes(file.type)
  if (!isImage && !isVideo) throw new Error(`"${file.name}" is not supported. Use JPG, PNG, WebP, AVIF, MP4 or WebM.`)
  if (file.size > (isVideo ? MAX_BANNER_VIDEO_BYTES : MAX_BANNER_IMAGE_BYTES)) {
    throw new Error(`"${file.name}" is too large (max ${isVideo ? "50" : "10"} MB).`)
  }

  const presign = await fetch("/api/uploads/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filename: file.name, contentType: file.type, size: file.size, scope: "banner" }),
  })
  const instruction = (await presign.json().catch(() => ({}))) as { uploadUrl?: string; publicUrl?: string; error?: string }
  if (!presign.ok || !instruction.uploadUrl || !instruction.publicUrl) {
    throw new Error(instruction.error || "The upload service is unavailable.")
  }
  const put = await fetch(instruction.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file })
  if (!put.ok) throw new Error(`"${file.name}" could not be uploaded.`)
  return instruction.publicUrl
}

/** Preview + upload/replace/remove for one image or video; files can also be dropped on it. */
function MediaPicker({
  label,
  hint,
  value,
  onChange,
  aspect,
}: {
  label: string
  hint: string
  value: string
  onChange: (url: string) => void
  aspect: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)

  const upload = async (file: File | undefined) => {
    if (!file || isUploading) return
    setIsUploading(true)
    try {
      onChange(await uploadMedia(file))
      toast.success("Uploaded. Save sections to publish.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The upload failed. Try again.")
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="grid gap-1.5">
      <span className="text-[11px] font-semibold text-neutral-700">{label}</span>
      <div
        onDragOver={(event) => {
          if (!Array.from(event.dataTransfer.types).includes("Files")) return
          event.preventDefault()
          setIsDragOver(true)
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(event) => {
          if (!Array.from(event.dataTransfer.types).includes("Files")) return
          event.preventDefault()
          setIsDragOver(false)
          void upload(event.dataTransfer.files[0])
        }}
        className={`relative w-full overflow-hidden rounded-lg border border-dashed ${aspect} ${
          isDragOver ? "border-black bg-neutral-100" : "border-neutral-300 bg-neutral-50"
        }`}
      >
        {value ? (
          <BannerMediaPreview src={value} alt={label} sizes="320px" />
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 p-2 text-center text-[11px] text-neutral-500 hover:bg-neutral-100"
          >
            <UploadCloud className="size-4" />
            Upload or drop image / video
            <span className="text-[10px] text-neutral-400">{hint}</span>
          </button>
        )}
        {isUploading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/75">
            <LoaderCircle className="size-5 animate-spin text-neutral-500" />
          </div>
        ) : null}
      </div>
      {value ? (
        <div className="flex gap-1.5">
          <button
            type="button"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 text-[11px] font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
          >
            <UploadCloud className="size-3" /> Replace
          </button>
          <button
            type="button"
            disabled={isUploading}
            onClick={() => onChange("")}
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-neutral-200 bg-white px-2 text-[11px] font-medium text-neutral-700 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
          >
            <X className="size-3" /> Remove
          </button>
        </div>
      ) : null}
      <input
        ref={inputRef}
        type="file"
        accept={MEDIA_ACCEPT}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ""
          void upload(file)
        }}
      />
    </div>
  )
}

function TileEditor({
  tile,
  label,
  layout,
  onChange,
}: {
  tile: HomeSectionTile
  label: string
  layout: HomeSectionLayout
  onChange: (tile: HomeSectionTile) => void
}) {
  const set = (patch: Partial<HomeSectionTile>) => onChange({ ...tile, ...patch })
  const desktopAspect = layout === "split" ? "aspect-[4/5] max-w-[220px]" : "aspect-[16/7]"
  return (
    <div className="grid gap-3 rounded-lg border border-neutral-200 p-3">
      <p className="text-xs font-bold text-neutral-900">{label}</p>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <MediaPicker
          label="Desktop image or video"
          hint={layout === "split" ? "Portrait, about 1080 × 1350 px" : "Wide, about 1920 × 840 px"}
          value={tile.media}
          onChange={(media) => set({ media })}
          aspect={desktopAspect}
        />
        <MediaPicker
          label="Phone version (optional)"
          hint="About 1080 × 1350 px"
          value={tile.mobileMedia}
          onChange={(mobileMedia) => set({ mobileMedia })}
          aspect="aspect-[4/5] max-w-[140px]"
        />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <input className={fieldClass} value={tile.title} maxLength={150} placeholder="Title (optional)" onChange={(e) => set({ title: e.target.value })} />
        <input className={fieldClass} value={tile.subtitle} maxLength={250} placeholder="Subtitle (optional)" onChange={(e) => set({ subtitle: e.target.value })} />
        <input className={fieldClass} value={tile.ctaText} maxLength={60} placeholder="Button text (optional)" onChange={(e) => set({ ctaText: e.target.value })} />
        <input className={fieldClass} value={tile.link} maxLength={500} placeholder="Link, e.g. /collections/originals" onChange={(e) => set({ link: e.target.value })} />
      </div>
    </div>
  )
}

/**
 * "Custom sections" on the Banners page: extra full-width or split image/video
 * banners placed after any built-in homepage section.
 */
export function HomeSectionsManager({ initial }: { initial: HomeCustomSection[] }) {
  const [sections, setSections] = useState(initial)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, startSaving] = useTransition()

  const update = (next: HomeCustomSection[]) => {
    setSections(next)
    setIsDirty(true)
  }
  const patch = (index: number, value: Partial<HomeCustomSection>) =>
    update(sections.map((section, i) => (i === index ? { ...section, ...value } : section)))

  const addSection = (layout: HomeSectionLayout) =>
    update([
      ...sections,
      {
        id: `section-${Date.now().toString(36)}`,
        layout,
        after: "feature",
        isActive: true,
        tiles: Array.from({ length: tilesForLayout(layout) }, emptyTile),
      },
    ])

  const changeLayout = (index: number, layout: HomeSectionLayout) => {
    const tiles = sections[index].tiles
    const count = tilesForLayout(layout)
    patch(index, { layout, tiles: count > tiles.length ? [...tiles, emptyTile()] : tiles.slice(0, count) })
  }

  const move = (index: number, direction: -1 | 1) => {
    const next = [...sections]
    ;[next[index], next[index + direction]] = [next[index + direction], next[index]]
    update(next)
  }

  const save = () =>
    startSaving(async () => {
      const result = await saveHomeCustomSectionsAction(sections)
      if (!result.success) {
        toast.error(result.message)
        return
      }
      setIsDirty(false)
      toast.success("Custom sections saved and live on the homepage.")
    })

  return (
    <section className="overflow-hidden rounded-xl border border-neutral-200/90 bg-white shadow-xs">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-start gap-3.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-neutral-900 text-white shadow-2xs">
            <Plus className="size-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-neutral-900">Custom sections</h2>
            <p className="mt-0.5 max-w-xl text-xs text-neutral-500">
              Add your own full-width or split (2-image) banners anywhere on the homepage. Each one shows right after the section you choose, e.g. after
              &ldquo;02 · Feature banner&rdquo;. Every tile takes an image or a video.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => addSection("single")}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
          >
            <RectangleHorizontal className="size-3.5" /> Add full-width
          </button>
          <button
            type="button"
            onClick={() => addSection("split")}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
          >
            <LayoutPanelLeft className="size-3.5" /> Add split (2 images)
          </button>
          <button
            type="button"
            disabled={!isDirty || isSaving}
            onClick={save}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-neutral-900 px-3 text-xs font-semibold text-white hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isSaving ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
            {isSaving ? "Saving" : isDirty ? "Save sections" : "Saved"}
          </button>
        </div>
      </div>

      {sections.length === 0 ? (
        <p className="border-t border-neutral-100 px-5 py-6 text-center text-xs text-neutral-500">
          No custom sections yet. Use &ldquo;Add full-width&rdquo; or &ldquo;Add split (2 images)&rdquo; to create one.
        </p>
      ) : (
        <div className="grid gap-3 border-t border-neutral-100 bg-neutral-50/60 p-3 sm:p-4">
          {sections.map((section, index) => {
            const live = isSectionLive(section)
            return (
              <div key={section.id} className="grid gap-3 rounded-xl border border-neutral-200 bg-white p-3 sm:p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-neutral-900">Custom section {index + 1}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      live ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {live ? "Visible" : section.isActive ? "Hidden: add media to every tile" : "Hidden: switched off"}
                  </span>
                  <div className="ml-auto flex items-center gap-1">
                    <button type="button" disabled={index === 0} onClick={() => move(index, -1)} aria-label="Move section up" className="grid size-7 cursor-pointer place-items-center rounded-md border border-neutral-200 text-neutral-600 hover:bg-neutral-50 disabled:opacity-35">
                      <ArrowUp className="size-3.5" />
                    </button>
                    <button type="button" disabled={index === sections.length - 1} onClick={() => move(index, 1)} aria-label="Move section down" className="grid size-7 cursor-pointer place-items-center rounded-md border border-neutral-200 text-neutral-600 hover:bg-neutral-50 disabled:opacity-35">
                      <ArrowDown className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Remove custom section ${index + 1}? Click Save sections afterwards to apply.`)) {
                          update(sections.filter((_, i) => i !== index))
                        }
                      }}
                      aria-label="Remove section"
                      className="grid size-7 cursor-pointer place-items-center rounded-md border border-neutral-200 text-neutral-600 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
                  <label className="grid gap-1 text-[11px] font-semibold text-neutral-700">
                    Show after
                    <select className={fieldClass} value={section.after} onChange={(e) => patch(index, { after: e.target.value as HomeSlot })}>
                      {HOME_SLOTS.map((slot) => (
                        <option key={slot.key} value={slot.key}>
                          {slot.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="grid gap-1 text-[11px] font-semibold text-neutral-700">
                    Layout
                    <select className={fieldClass} value={section.layout} onChange={(e) => changeLayout(index, e.target.value as HomeSectionLayout)}>
                      {HOME_SECTION_LAYOUTS.map((layout) => (
                        <option key={layout.key} value={layout.key}>
                          {layout.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 px-2.5 text-xs font-medium text-neutral-800">
                    <input type="checkbox" checked={section.isActive} onChange={(e) => patch(index, { isActive: e.target.checked })} className="size-4 accent-black" />
                    Show on site
                  </label>
                </div>

                <div className={`grid gap-3 ${section.layout === "split" ? "lg:grid-cols-2" : ""}`}>
                  {section.tiles.map((tile, tileIndex) => (
                    <TileEditor
                      key={tileIndex}
                      tile={tile}
                      layout={section.layout}
                      label={section.layout === "split" ? (tileIndex === 0 ? "Left" : "Right") : "Banner"}
                      onChange={(next) => patch(index, { tiles: section.tiles.map((t, j) => (j === tileIndex ? next : t)) })}
                    />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
