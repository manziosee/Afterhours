import { ImageResponse } from 'next/og'
import { getStory } from '@/lib/content'
import { categoryMeta, site } from '@/lib/site'

export const alt = 'Afterhours story'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function StoryOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const story = await getStory(slug)
  const title = story?.title ?? site.name
  const category = story?.data.category
  const accent = category ? categoryMeta[category].accent : '#f7f7f5'
  const image = story?.data.image?.replace(/w=\d+/, 'w=1200')

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: '#171716', color: '#fff', fontFamily: 'sans-serif' }}>
        {image && <img src={image} alt="" width={1200} height={630} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,.1) 35%, rgba(0,0,0,.88) 100%)' }} />
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', padding: '56px 64px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 24, letterSpacing: 4 }}>
            <span style={{ fontWeight: 800 }}>AFTERHOURS.</span>
            {category && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: accent, color: '#111', borderRadius: 40, padding: '8px 20px', fontSize: 22, fontWeight: 700 }}>
                {category.toUpperCase()}
              </div>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: title.length > 32 ? 76 : 96, fontWeight: 800, letterSpacing: -4, lineHeight: 0.95, maxWidth: 1000 }}>{title}</div>
            {story?.data.description && <div style={{ marginTop: 22, fontSize: 28, color: '#dcdcd8', maxWidth: 900, lineHeight: 1.35 }}>{story.data.description}</div>}
          </div>
        </div>
      </div>
    ),
    size,
  )
}
