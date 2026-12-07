
import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { MusicProvider } from "./context/MusicContext";
import { MusicDiceProvider } from "./context/MusicDiceContext";
import ReelUpload from "./pages/ReelUpload";

import Navbar from "./components/Navbar";
import MusicPlayer from "./components/MusicPlayer";
import ProtectedRoute from "./components/ProtectedRoute";
import Reel from "./pages/Reel";

import Home from "./pages/Home";
import Search from "./pages/Search";
import Upload from "./pages/Upload";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Profile from "./pages/Profile";
import MySongs from "./pages/MySongs";
import Library from "./pages/Library";
import RecentlyPlayed from "./pages/RecentlyPlayed";
import Queue from "./pages/Queue";
import Playlists from "./pages/Playlists";
import PlaylistDetail from "./pages/PlaylistDetail";
import Album from "./pages/Album";
import Artist from "./pages/Artist";
import Genre from "./pages/Genre";
import Suggestions from "./pages/Suggestions";

import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminSongs from "./pages/AdminSongs";
import AdminPosters from "./pages/AdminPosters";
import VideoPosters from "./pages/VideoPosters";
import BulkUploadSongs from "./pages/BulkUploadSongs";

import SongStatusUpload from "./pages/SongStatusUpload";
import Interact from "./pages/Interact";
import MusicDiceParty from "./pages/MusicDiceParty";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <MusicProvider>
          <MusicDiceProvider>

            <div className="min-h-screen bg-black text-white">

              <Navbar />

              <main className="pb-24">

                <Routes>

                  {/* HOME */}

                  <Route
                    path="/"
                    element={<Home />}
                  />

                  {/* SEARCH */}

                  <Route
                    path="/search"
                    element={<Search />}
                  />

                  {/* MUSIC DICE PARTY */}

                  <Route
                    path="/music-dice-party"
                    element={<MusicDiceParty />}
                  />

                  {/* INTERACT */}

                  <Route
                    path="/interact"
                    element={<Interact />}
                  />

                  {/* AUTH */}

                  <Route
                    path="/login"
                    element={<Login />}
                  />

                  <Route
                    path="/signup"
                    element={<Signup />}
                  />

                  <Route
                    path="/forgot-password"
                    element={<ForgotPassword />}
                  />

                  <Route path="/reel" element={<Reel />} />
                  <Route path="/reel-upload" element={<ReelUpload />} />

                  <Route
                    path="/reset-password/:token"
                    element={<ResetPassword />}
                  />

                  {/* UPLOAD */}

                  <Route
                    path="/upload"
                    element={
                      <ProtectedRoute>
                        <Upload />
                      </ProtectedRoute>
                    }
                  />

                  {/* PROFILE */}

                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <Profile />
                      </ProtectedRoute>
                    }
                  />

                  {/* MY SONGS */}

                  <Route
                    path="/my-songs"
                    element={
                      <ProtectedRoute>
                        <MySongs />
                      </ProtectedRoute>
                    }
                  />

                  {/* LIBRARY */}

                  <Route
                    path="/library"
                    element={
                      <ProtectedRoute>
                        <Library />
                      </ProtectedRoute>
                    }
                  />

                  {/* RECENTLY PLAYED */}

                  <Route
                    path="/recently-played"
                    element={
                      <ProtectedRoute>
                        <RecentlyPlayed />
                      </ProtectedRoute>
                    }
                  />

                  {/* QUEUE */}

                  <Route
                    path="/queue"
                    element={
                      <ProtectedRoute>
                        <Queue />
                      </ProtectedRoute>
                    }
                  />

                  {/* PLAYLISTS */}

                  <Route
                    path="/playlists"
                    element={
                      <ProtectedRoute>
                        <Playlists />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/playlists/:playlistId"
                    element={
                      <ProtectedRoute>
                        <PlaylistDetail />
                      </ProtectedRoute>
                    }
                  />

                  {/* ALBUM */}

                  <Route
                    path="/album/:albumName"
                    element={<Album />}
                  />

                  {/* ARTIST */}

                  <Route
                    path="/artist/:artistName"
                    element={<Artist />}
                  />

                  {/* GENRE */}

                  <Route
                    path="/genre/:genreName"
                    element={<Genre />}
                  />

                  {/* SUGGESTIONS */}

                  <Route
                    path="/suggestions"
                    element={<Suggestions />}
                  />

                  {/* ADMIN */}

                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/admin/users"
                    element={
                      <ProtectedRoute>
                        <AdminUsers />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/admin/songs"
                    element={
                      <ProtectedRoute>
                        <AdminSongs />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/admin/posters"
                    element={
                      <ProtectedRoute>
                        <AdminPosters />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/admin/video-posters"
                    element={
                      <ProtectedRoute>
                        <VideoPosters />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/admin/songs/bulk"
                    element={
                      <ProtectedRoute>
                        <BulkUploadSongs />
                      </ProtectedRoute>
                    }
                  />

                  {/* SONG STATUS */}

                  <Route
                    path="/song-status-upload"
                    element={
                      <ProtectedRoute>
                        <SongStatusUpload />
                      </ProtectedRoute>
                    }
                  />

                </Routes>

              </main>

              <MusicPlayer />

            </div>

          </MusicDiceProvider>
        </MusicProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
