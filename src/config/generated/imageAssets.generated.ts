import { configureImageAssets, toImagePath, type FolderMeta } from '@lius1314/visual-dashboard-scaffold'
import spec from './imageAssets.generated.json'

const assets = Object.fromEntries(spec.folders.map((folder) => [folder.key, folder.files]))
const folders: FolderMeta[] = spec.folders.map(({ key, label, hint }) => ({ key, label, hint }))
configureImageAssets({ basePath: spec.basePath, assets, folders })

export type GeneratedImageId = keyof typeof spec.resources
export const DASHBOARD_IMAGES = Object.fromEntries(
  Object.entries(spec.resources).map(([id, resource]) => [id, toImagePath(resource.folder, resource.file)]),
) as Record<GeneratedImageId, string>

export const GENERATED_IMAGES = DASHBOARD_IMAGES
export const generatedImage = (id: GeneratedImageId) => DASHBOARD_IMAGES[id]
