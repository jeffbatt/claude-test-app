import Header from "./Header";
import BookingApp from "./BookingApp";

export default function Home() {
  return (
    <>
      <Header current="book" />
      <main><BookingApp /></main>
      <footer>Pay at the shop. To change or cancel a booking, call the shop.</footer>
    </>
  );
}
