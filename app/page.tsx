"use client";

import React from "react";
import { usePlatform } from "@/components/PlatformContext";
import LandingHero from "@/components/public/LandingHero";
import ExecutiveOverviewDashboard from "@/components/ExecutiveOverviewDashboard";

export default function HomePage() {
  const { isDashboard } = usePlatform();

  if (!isDashboard) {
    return <LandingHero />;
  }

  return <ExecutiveOverviewDashboard />;
}
