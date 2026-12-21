import AdminPanel from '../../components/AdminPanel.jsx';
import Footer from '../../components/Footer.jsx';

export const metadata = {
  title: 'Organiser panel – Secret Santa RDA AIIMS Kalyani',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <>
      <AdminPanel />
      <Footer admin />
    </>
  );
}
