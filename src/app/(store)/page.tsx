import { Cafe } from "@/components/store/Cafe";
import { Footer } from "@/components/store/Footer";
import { Hero } from "@/components/store/Hero";
import { BeansSection } from "@/components/store/BeansSection";
import { Story } from "@/components/store/story/Story";
import { db } from "@/server/db";
import { getStoreData } from "@/server/services/store";

export const revalidate = 3600;

export default async function StorePage() {
  const data = await getStoreData(db, new Date());
  return (
    <>
      <Hero
        roastDate={data.roastDate}
        roastDayNumber={data.roastDayNumber}
        isRoastDay={data.isRoastDay}
        originCount={data.products.length}
      />
      <Story />
      <BeansSection products={data.products} roastDate={data.roastDate} roastDayNumber={data.roastDayNumber} />
      <Cafe />
      <Footer roastDate={data.roastDate} roastDayNumber={data.roastDayNumber} />
    </>
  );
}
