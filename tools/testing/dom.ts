import { GlobalRegistrator } from '@happy-dom/global-registrator'

// Component tests render into a simulated document. The other tests ignore it.
GlobalRegistrator.register({ url: 'http://localhost:3000/' })
