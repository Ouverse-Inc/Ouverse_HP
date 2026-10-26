import SEO from '../components/SEO';
import { Contact } from '../components/sections/Contact';
import { StageProvider } from '../components/stage/StageProvider';
import { About } from './home/About';
import { Approach } from './home/Approach';
import { Company } from './home/Company';
import { Hero } from './home/Hero';
import { Reads } from './home/Reads';
import { Services } from './home/Services';

/**
 * トップページ。章の順: ヒーロー → 01 私たちについて → 02 サービス → 03 取り組み → 04 会社概要 → 読みもの → 05 お問い合わせ。
 * 3D はページで 1 つのステージ（<StageProvider>）を共有する。ヘッダー・フッターは <Layout> が出す。
 */
export default function HomePage() {
  return (
    <StageProvider>
      <SEO path="/" />
      <Hero />
      <About />
      <Services />
      <Approach />
      <Company />
      <Reads />
      <Contact />
    </StageProvider>
  );
}
