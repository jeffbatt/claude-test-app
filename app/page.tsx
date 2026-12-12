import Header from "./Header";
import ClientOnly from "./ClientOnly";
import BookingApp from "./BookingApp";

export default function Home() {
  return (
    <>
      <Header current="book" />
      <main><ClientOnly><BookingApp /></ClientOnly></main>
      <footer>Pay at the shop. To change or cancel a booking, call the shop.</footer>
    </>
  );
}
