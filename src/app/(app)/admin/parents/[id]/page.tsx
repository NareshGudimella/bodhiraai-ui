import { PersonPage } from "../../people/person-page";

export default async function Page({ params }: PageProps<"/admin/parents/[id]">) {
  return <PersonPage id={(await params).id} section="parents" />;
}
