import { useState } from "react";
import { Search as SearchIcon } from "lucide-react";
import SongCard from "../components/SongCard";

function Search() {
    const [query, setQuery] = useState("");
    const [songs, setSongs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);

    const handleSearch = async (e) => {
        e.preventDefault();

        const searchText = query.trim();

        if (!searchText) {
            return;
        }

        setLoading(true);
        setSearched(true);

        try {
            const response = await fetch(
                `https://music-pwa-production.up.railway.app/api/songs/search?q=${encodeURIComponent(
                    searchText
                )}`
            );

            const data = await response.json();

            setSongs(
                Array.isArray(data)
                    ? data
                    : data.songs || []
            );
        } catch (error) {
            console.error(
                "Search error:",
                error
            );

            setSongs([]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-10">

            {/* TITLE */}
            <div className="mb-6">

                <h1 className="text-3xl font-bold md:text-4xl">
                    Search 🎵
                </h1>

                <p className="mt-2 text-gray-400">
                    Find songs, artists, albums and genres.
                </p>

            </div>


            {/* SEARCH BOX */}
            <form
                onSubmit={handleSearch}
                className="mb-8 flex gap-2"
            >

                <div className="relative flex-1">

                    <SearchIcon
                        size={20}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                    />

                    <input
                        type="text"
                        value={query}
                        onChange={(e) =>
                            setQuery(e.target.value)
                        }
                        placeholder="Search songs, artists..."
                        className="h-12 w-full rounded-xl border border-white/10 bg-zinc-900 pl-12 pr-4 text-white outline-none transition placeholder:text-gray-500 focus:border-white/30"
                    />

                </div>


                <button
                    type="submit"
                    disabled={loading}
                    className="rounded-xl bg-white px-5 font-semibold text-black transition hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {loading
                        ? "Searching..."
                        : "Search"}
                </button>

            </form>


            {/* RESULTS */}
            {loading && (
                <div className="py-10 text-center text-gray-400">
                    Searching... 🔎
                </div>
            )}


            {!loading &&
                searched &&
                songs.length === 0 && (
                    <div className="py-10 text-center">

                        <div className="text-4xl">
                            🎵
                        </div>

                        <p className="mt-3 text-gray-400">
                            No songs found.
                        </p>

                    </div>
                )}


            {!loading && songs.length > 0 && (
                <section>

                    <h2 className="mb-4 text-xl font-semibold">
                        Search Results
                    </h2>

                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">

                        {songs.map((song) => (
                            <SongCard
                                key={song._id}
                                song={song}
                            />
                        ))}

                    </div>

                </section>
            )}

        </div>
    );
}

export default Search;