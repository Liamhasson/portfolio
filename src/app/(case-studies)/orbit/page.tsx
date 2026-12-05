import type { Metadata } from "next";
import { caseStudyMetadata } from "@/lib/site";
import { CaseStudyPage } from "@/components/case-study/case-study-page";
import { orbitEntry } from "@/content/case-studies/orbit.entry";

const entry = orbitEntry;
const { study } = entry;

export const metadata: Metadata = caseStudyMetadata(study);

export default function OrbitPage() {
  return <CaseStudyPage {...entry} />;
}
