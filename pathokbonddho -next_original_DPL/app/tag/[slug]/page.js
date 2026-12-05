import ScrollToSection from '../../components/ScrollToSection';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import LoadMoreNews from '../../components/LoadMoreNews';

function safeDecode(value) {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}

async function resolveTagName(slugOrName) {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    try {
        const res = await fetch(`${API_URL}/tags?limit=500`, { next: { revalidate: 300 } });
        if (!res.ok) return slugOrName;
        const data = await res.json();
        const tags = Array.isArray(data) ? data : (data.tags || data.rows || []);
        const match = tags.find(
            (t) => t.slug === slugOrName || t.name === slugOrName
        );
        return match?.name || slugOrName;
    } catch {
        return slugOrName;
    }
}

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const decodedSlug = safeDecode(slug);
    const displayName = await resolveTagName(decodedSlug);

    return {
        title: `#${displayName} - পাঠকবন্ধু`,
        description: `#${displayName} ট্যাগের সকল সংবাদ`,
    };
}

export default async function TagNewsPage({ params }) {
    const { slug } = await params;
    const decodedSlug = safeDecode(slug);
    const displayName = await resolveTagName(decodedSlug);

    return (
        <>
            <ScrollToSection />
            <Header />
            <main className="main-content min-vh-100 bg-white">
                <LoadMoreNews tag={decodedSlug} title={`#${displayName}`} />
            </main>
            <Footer />
        </>
    );
}
