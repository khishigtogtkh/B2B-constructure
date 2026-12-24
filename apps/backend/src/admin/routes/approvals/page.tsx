import { Container, Heading, Toaster } from "@medusajs/ui";
import { ApprovalsTable } from "./components/approvals-table";

const Approvals = () => {
  return (
    <>
      <Container className="flex flex-col p-0 overflow-hidden">
        <Heading className="p-6 pb-0 font-sans font-medium h1-core">
          Худалдан авах хүсэлт
        </Heading>
        <ApprovalsTable />
      </Container>
      <Toaster />
    </>
  );
};

// No route config: the store doesn't offer this yet, so it's kept out of the menu.

export default Approvals;
