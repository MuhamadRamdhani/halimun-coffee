import { Hero } from "@/components/store/Hero";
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
    </>
  );
}
