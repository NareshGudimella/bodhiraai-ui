import type { Metadata } from "next";
import { NewPerson } from "../../people/new-person";

export const metadata: Metadata = { title: "Add to Students" };

export default async function Page({ searchParams }: PageProps<"/admin/students/new">) {
  const { role } = await searchParams;
  return <NewPerson section="students" role={typeof role === "string" ? role : undefined} />;
}
