import { Container, Heading, Toaster } from "@medusajs/ui";
import { QuotesTable } from "./components/quotes-table";

const Quotes = () => {
  return (
    <>
      <Container className="flex flex-col p-0 overflow-hidden">
        <Heading className="p-6 pb-0 font-sans font-medium h1-core">
          Үнийн санал
        </Heading>

        <QuotesTable />
      </Container>
      <Toaster />
    </>
  );
};

// No route config: the store doesn't offer this yet, so it's kept out of the menu.

export default Quotes;
