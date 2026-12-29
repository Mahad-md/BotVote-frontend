import '@fontsource-variable/rubik';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Link, RouterProvider } from 'react-router-dom';
import { Layout } from './components/Layout.tsx';
import { SessionProvider } from './lib/session.tsx';
import { Auth } from './pages/Auth.tsx';
import { CreatePoll } from './pages/CreatePoll.tsx';
import { Home } from './pages/Home.tsx';
import { HowItWorks } from './pages/HowItWorks.tsx';
import { PollPage } from './pages/PollPage.tsx';
import './styles.css';

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/poll/:id', element: <PollPage /> },
      { path: '/how-it-works', element: <HowItWorks /> },
      { path: '/create', element: <CreatePoll /> },
      { path: '/signup', element: <Auth key="signup" mode="signup" /> },
      { path: '/login', element: <Auth key="login" mode="login" /> },
      {
        path: '*',
        element: (
          <section className="band page">
            <h1>Page not found</h1>
            <Link className="button" to="/">
              See all polls
            </Link>
          </section>
        ),
      },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SessionProvider>
      <RouterProvider router={router} />
    </SessionProvider>
  </StrictMode>,
);
