import { createFileRoute } from "@tanstack/react-router";
import { StudyRoom } from "../components/StudyRoom";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Study Room — a quiet sanctuary for deep study" },
      { name: "description", content: "Focus tools, Pomodoro pacing and classical fine art backdrops behind fluted and liquid glass." },
      { property: "og:title", content: "Study Room" },
      { property: "og:description", content: "A quiet sanctuary for deep study over classical masterpieces." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <StudyRoom />;
}
