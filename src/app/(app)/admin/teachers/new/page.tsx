import type { Metadata } from "next";
import { NewPerson } from "../../people/new-person";

export const metadata: Metadata = { title: "Add to Teachers" };

export default async function Page({ searchParams }: PageProps<"/admin/teachers/new">) {
  const { role } = await searchParams;
  return <NewPerson section="teachers" role={typeof role === "string" ? role : undefined} />;
}
