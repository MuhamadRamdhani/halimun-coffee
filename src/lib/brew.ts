export function brewPlan(coffeeG: number, ratio: 15 | 16 | 17) {
  const waterG = coffeeG * ratio;
  const bloomG = coffeeG * 2;
  const secondPourToG = Math.round(waterG * 0.6);
  const steps = [
    { at: "0:00", text: `Bloom: pour ${bloomG} g of water, swirl gently` },
    { at: "0:45", text: `Pour slowly in circles up to ${secondPourToG} g` },
    { at: "1:30", text: `Pour again up to ${waterG} g` },
    { at: "3:00", text: "Drawdown ends around 3:00 – 3:30" },
  ];
  return { waterG, bloomG, secondPourToG, steps };
}
