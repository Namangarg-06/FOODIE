import type { Metadata } from "next";
import { FoodHomeClient } from "@/components/FoodHomeClient";

export const metadata: Metadata = {
  title: "Explore Food, Cafes & Mess in Indore | BiteRoute",
  description:
    "Browse restaurants, cafes, cloud kitchens, mess services, and weekly/monthly tiffin subscriptions in Vijay Nagar and Bhawarkua, Indore.",
};

export default function ExplorePage() {
  return <FoodHomeClient />;
}
