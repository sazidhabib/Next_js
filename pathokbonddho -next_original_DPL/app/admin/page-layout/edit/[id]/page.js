import { headers } from 'next/headers';
import { jwtDecode } from 'jwt-decode';
import PageLayoutEditClient from './PageLayoutEditClient';

async function getInitialEditData(id, token) {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    try {
        const [layoutRes, tagsRes, menusRes, designsRes] = await Promise.all([
            fetch(`${API_URL}/layout/${id}`, {
                headers: { 'Authorization': `Bearer ${token}` },
                next: { revalidate: 0 }
            }),
            fetch(`${API_URL}/tags`, {
                headers: { 'Authorization': `Bearer ${token}` },
                next: { revalidate: 0 }
            }),
            fetch(`${API_URL}/menus`, {
                headers: { 'Authorization': `Bearer ${token}` },
                next: { revalidate: 0 }
            }),
            fetch(`${API_URL}/designs`, {
                headers: { 'Authorization': `Bearer ${token}` },
                next: { revalidate: 0 }
            })
        ]);

        const layout = layoutRes.ok ? await layoutRes.json() : null;
        const tagsData = tagsRes.ok ? await tagsRes.json() : { tags: [] };
        const menusData = menusRes.ok ? await menusRes.json() : { data: [] };
        let designsData = [];
        if (designsRes.ok) {
            const data = await designsRes.json();
            designsData = data.designs || data.data || data || [];
        }

        return {
            layout: layout?.data || layout,
            tags: tagsData.tags || [],
            menus: menusData.data || [],
            designs: Array.isArray(designsData) ? designsData : []
        };
    } catch (err) {
        console.error("Fetch layout edit data error (server):", err);
        return { layout: null, tags: [], menus: [], designs: [] };
    }
}

export default async function PageLayoutEditPage({ params }) {
    const { id } = await params;
    const headersList = await headers();
    const cookieHeader = headersList.get('cookie') || '';
    const token = cookieHeader.split('; ').find(row => row.startsWith('token='))?.split('=')[1];

    let isAdmin = false;
    if (token) {
        try {
            const user = jwtDecode(token);
            isAdmin = user.role === 'admin' || user.role === 'superadmin' || user.isAdmin;
        } catch (e) {
            console.error("JWT decode error in PageLayoutEditPage:", e);
        }
    }

    const { layout, tags, menus, designs } = isAdmin && token
        ? await getInitialEditData(id, token)
        : { layout: null, tags: [], menus: [], designs: [] };

    return (
        <PageLayoutEditClient
            pageId={id}
            initialLayout={layout}
            initialTags={tags}
            initialMenus={menus}
            initialDesigns={designs}
            isAdmin={isAdmin}
        />
    );
}
