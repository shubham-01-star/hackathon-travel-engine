import { useTripStore } from './store/useTripStore';
import { Layout } from './components/Layout';
import { Wizard } from './components/Wizard';
import { Itinerary } from './components/Itinerary';

function App() {
  const { itinerary } = useTripStore();

  return (
    <Layout>
      {itinerary ? <Itinerary /> : <Wizard onComplete={() => window.scrollTo(0, 0)} />}
    </Layout>
  )
}

export default App
