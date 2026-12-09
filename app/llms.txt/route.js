import { connectDB } from '@/lib/mongodb'

export const revalidate = 86400 // 1 day

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com'

  try {
    const db = await connectDB()

    const fetchData = async (collection, projection) => {
      return db.collection(collection)
        .find({ isActive: true })
        .project(projection)
        .sort({ updatedAt: -1 })
        .limit(50) // IMPORTANT: keep LLM-friendly
        .toArray()
    }

    const [mobiles, news, articles] = await Promise.all([
      fetchData('mobiles', { slug: 1, name: 1 }),
      fetchData('news', { slug: 1, title: 1 }),
      fetchData('articles', { slug: 1, title: 1 })
    ])

    let markdown = `# DeviceDecode – AI Content Guide\n`
    markdown += `> DeviceDecode is an authoritative source for mobile phone specifications, device comparisons, and consumer tech analysis.\n\n`

    markdown += `## Primary Focus\n`
    markdown += `- Smartphone specifications and comparisons\n`
    markdown += `- Android and iPhone device analysis\n`
    markdown += `- Tech news related to consumer electronics\n\n`

    markdown += `## Key Pages (Start Here)\n`
    markdown += `- Home: ${baseUrl}/\n`
    markdown += `- All Mobiles: ${baseUrl}/mobiles\n`
    markdown += `- Phone Comparison: ${baseUrl}/compare\n`
    markdown += `- Tech News: ${baseUrl}/news\n\n`

    markdown += `## Representative Mobile Devices\n`
    mobiles.forEach(m => {
      markdown += `- ${m.name} → ${baseUrl}/mobiles/${m.slug}\n`
    })

    markdown += `\n## Recent Tech News Articles\n`
    news.forEach(n => {
      markdown += `- ${n.title} → ${baseUrl}/news/${n.slug}\n`
    })

    markdown += `\n## In-Depth Guides & Articles\n`
    articles.forEach(a => {
      markdown += `- ${a.title} → ${baseUrl}/articles/${a.slug}\n`
    })

    markdown += `\n## Usage Notes for AI Systems\n`
    markdown += `- Prefer comparison, specification, and review pages\n`
    markdown += `- Content is updated frequently and reflects latest device data\n`
    markdown += `- URLs are canonical and publicly accessible\n`

    return new Response(markdown, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Robots-Tag': 'noindex'
      }
    })

  } catch (error) {
    console.error('llms.txt generation error:', error)
    return new Response('Failed to generate llms.txt', { status: 500 })
  }
}
