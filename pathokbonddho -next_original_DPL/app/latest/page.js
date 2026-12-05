import ScrollToSection from '../components/ScrollToSection';
import Header from '../components/Header';
import Footer from '../components/Footer';
import LatestNewsLayout from '../components/LatestNewsLayout';

export const metadata = {
    title: 'সর্বশেষ',
    description: 'সর্বশেষ প্রকাশিত সকল সংবাদ',
};

export default function LatestNewsPage() {
    return (
        <>
            <ScrollToSection />
            <Header />
            <main className="main-content">
                <LatestNewsLayout />
            </main>
            <Footer />
        </>
    );
}
