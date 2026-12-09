
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  ExternalLink,
  FileText,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock3,
  MapPin,
  User,
  Phone,
  Mail,
  Users,
  Tag,
} from "lucide-react";

const API_URL =
  "https://vrxtoxsfbf.execute-api.ap-southeast-2.amazonaws.com/contents";

const POSTS_PER_PAGE = 10;

async function getSortedPosts() {
  const response = await fetch(API_URL, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to load posts. HTTP ${response.status}`);
  }

  const data = await response.json();

  if (!data.success || !Array.isArray(data.items)) {
    throw new Error("Invalid API response");
  }

  return [...data.items].sort(
    (a, b) =>
      new Date(b.occurred_at).getTime() -
      new Date(a.occurred_at).getTime()
  );
}

function getPostImage(content) {
  // First priority: WordPress featured image
  if (content?.featured_image) {
    return content.featured_image;
  }

  // Second priority: Extract first image from post HTML
  const html = content?.content_html || "";
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);

  return match ? match[1] : "";
}

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString();
}

function EventDetail({ icon: Icon, label, value, href }) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  return (
    <div className="flex items-start gap-2 text-sm text-gray-600">
      <Icon size={17} className="text-blue-600 mt-0.5 shrink-0" />

      <div className="min-w-0">
        <span className="font-semibold text-gray-700">
          {label}:{" "}
        </span>

        {href ? (
          <a
            href={href}
            className="text-blue-600 hover:underline break-all"
            target={href.startsWith("http") ? "_blank" : undefined}
            rel={
              href.startsWith("http")
                ? "noopener noreferrer"
                : undefined
            }
          >
            {value}
          </a>
        ) : (
          <span className="break-words">{value}</span>
        )}
      </div>
    </div>
  );
}

function Posts() {
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // Fetch posts directly from DynamoDB through API Gateway.
  const fetchPosts = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const sortedPosts = await getSortedPosts();

      setPosts(sortedPosts);
      setCurrentPage(1);
    } catch (err) {
      setError(
        err.message || "Unable to load WordPress posts."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadPosts = async () => {
      try {
        setError("");

        const sortedPosts = await getSortedPosts();

        if (isMounted) {
          setPosts(sortedPosts);
          setCurrentPage(1);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.message || "Unable to load WordPress posts."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadPosts();

    return () => {
      isMounted = false;
    };
  }, []);

  // Search posts by title.
  const filteredPosts = useMemo(() => {
    return posts.filter((item) =>
      String(item.content?.title || "")
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    );
  }, [posts, search]);

  // Pagination.
  const totalPages = Math.ceil(
    filteredPosts.length / POSTS_PER_PAGE
  );

  const startIndex = (currentPage - 1) * POSTS_PER_PAGE;

  const paginatedPosts = filteredPosts.slice(
    startIndex,
    startIndex + POSTS_PER_PAGE
  );

  const handleSearch = (value) => {
    setSearch(value);
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-gray-100 p-5 md:p-8">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">
              WordPress Posts & Events
            </h1>

            <p className="text-gray-500 mt-1">
              Live content loaded from DynamoDB through API Gateway.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchPosts(true)}
            disabled={loading || refreshing}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-5 py-3 rounded-lg transition"
          >
            <RefreshCw
              size={18}
              className={refreshing ? "animate-spin" : ""}
            />

            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">

          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center gap-4">
              <div className="bg-blue-100 text-blue-600 p-3 rounded-lg">
                <FileText size={25} />
              </div>

              <div>
                <p className="text-sm text-gray-500">
                  Total Published Posts
                </p>

                <h2 className="text-2xl font-bold text-gray-800">
                  {posts.length}
                </h2>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center gap-4">
              <div className="bg-green-100 text-green-600 p-3 rounded-lg">
                <Search size={25} />
              </div>

              <div>
                <p className="text-sm text-gray-500">
                  Matching Posts
                </p>

                <h2 className="text-2xl font-bold text-gray-800">
                  {filteredPosts.length}
                </h2>
              </div>
            </div>
          </div>

        </div>

        {/* Search */}
        <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
          <div className="relative">
            <Search
              size={20}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              placeholder="Search WordPress posts by title..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full border border-gray-200 rounded-lg py-3 pl-12 pr-4 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="bg-white rounded-xl p-12 flex flex-col items-center justify-center">
            <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />

            <p className="text-gray-500 mt-4">
              Loading WordPress posts...
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <p className="text-red-600 font-medium mb-4">
              {error}
            </p>

            <button
              type="button"
              onClick={() => fetchPosts()}
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Posts */}
        {!loading && !error && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {paginatedPosts.map((item) => {
                const imageUrl = getPostImage(item.content);

                const eventDetails = item.event_details || {};
                const eventCategories = Array.isArray(
                  item.event_categories
                )
                  ? item.event_categories
                  : [];

                const hasEventDetails = Object.values(
                  eventDetails
                ).some(
                  (value) =>
                    value !== undefined &&
                    value !== null &&
                    value !== ""
                );

                return (
                  <div
                    key={item.event_id}
                    className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition flex flex-col"
                  >
                    {/* Post Image */}
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={item.content?.title || "Post image"}
                        className="w-full h-56 object-cover"
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="w-full h-56 bg-gray-100 flex flex-col items-center justify-center text-gray-400">
                        <FileText size={42} />
                        <span className="text-sm mt-2">
                          No image available
                        </span>
                      </div>
                    )}

                    {/* Card Content */}
                    <div className="p-6 flex flex-col flex-1">

                      {/* Status */}
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-xs font-semibold bg-green-100 text-green-700 px-3 py-1 rounded-full">
                          Published
                        </span>

                        <span className="text-xs text-gray-400">
                          ID: {item.content?.id || "N/A"}
                        </span>
                      </div>

                      {/* Title */}
                      <h2 className="text-xl font-bold text-gray-800 mb-3">
                        {item.content?.title || "Untitled Post"}
                      </h2>

                      {/* Description */}
                      <p className="text-sm text-gray-600 mb-4 line-clamp-3">
                        {item.content?.content_text ||
                          "No description available."}
                      </p>

                      {/* Post Details */}
                      <div className="space-y-2 text-sm text-gray-500">
                        <p>
                          <strong className="text-gray-700">
                            Type:
                          </strong>{" "}
                          {item.content?.type || "Post"}
                        </p>

                        <p>
                          <strong className="text-gray-700">
                            Event:
                          </strong>{" "}
                          {item.event_type || "N/A"}
                        </p>

                        <p>
                          <strong className="text-gray-700">
                            Updated:
                          </strong>{" "}
                          {item.occurred_at
                            ? new Date(
                                item.occurred_at
                              ).toLocaleString()
                            : "N/A"}
                        </p>
                      </div>

                      {/* Event Information */}
                      {hasEventDetails && (
                        <div className="mt-5 border-t border-gray-100 pt-4">
                          <h3 className="text-lg font-semibold text-gray-800 mb-3">
                            Event Information
                          </h3>

                          <div className="space-y-3">
                            <EventDetail
                              icon={CalendarDays}
                              label="Event Date"
                              value={formatDate(
                                eventDetails.event_date
                              )}
                            />

                            <EventDetail
                              icon={Clock3}
                              label="Start Time"
                              value={eventDetails.start_time}
                            />

                            <EventDetail
                              icon={Clock3}
                              label="End Time"
                              value={eventDetails.end_time}
                            />

                            <EventDetail
                              icon={MapPin}
                              label="Venue"
                              value={eventDetails.venue}
                            />

                            <EventDetail
                              icon={User}
                              label="Organizer"
                              value={eventDetails.organizer_name}
                            />

                            <EventDetail
                              icon={Phone}
                              label="Mobile"
                              value={eventDetails.mobile}
                              href={
                                eventDetails.mobile
                                  ? `tel:${eventDetails.mobile}`
                                  : undefined
                              }
                            />

                            <EventDetail
                              icon={Mail}
                              label="Email"
                              value={eventDetails.email}
                              href={
                                eventDetails.email
                                  ? `mailto:${eventDetails.email}`
                                  : undefined
                              }
                            />

                            <EventDetail
                              icon={Users}
                              label="Capacity"
                              value={eventDetails.capacity}
                            />
                          </div>

                          {/* Registration */}
                          {eventDetails.registration_url && (
                            <a
                              href={eventDetails.registration_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-4 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white font-medium py-2.5 rounded-lg transition"
                            >
                              Register for Event
                              <ExternalLink size={16} />
                            </a>
                          )}
                        </div>
                      )}

                      {/* Event Categories */}
                      {eventCategories.length > 0 && (
                        <div className="mt-5 border-t border-gray-100 pt-4">
                          <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                            <Tag size={16} />
                            Event Categories
                          </h3>

                          <div className="flex flex-wrap gap-2">
                            {eventCategories.map((category, index) => (
                              <span
                                key={`${category}-${index}`}
                                className="text-xs font-medium bg-blue-100 text-blue-700 px-3 py-1.5 rounded-full"
                              >
                                {category}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* View Post */}
                      {item.content?.url && (
                        <a
                          href={item.content.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-5 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition"
                        >
                          View Post
                          <ExternalLink size={16} />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Empty State */}
            {filteredPosts.length === 0 && (
              <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                <FileText
                  size={45}
                  className="mx-auto text-gray-300 mb-4"
                />

                <h3 className="text-lg font-semibold text-gray-700">
                  No posts found
                </h3>

                <p className="text-gray-500 mt-1">
                  Try searching with another keyword.
                </p>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 bg-white rounded-xl shadow-sm p-5">

                <p className="text-sm text-gray-500">
                  Showing {startIndex + 1} to{" "}
                  {Math.min(
                    startIndex + POSTS_PER_PAGE,
                    filteredPosts.length
                  )}{" "}
                  of {filteredPosts.length} posts
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() =>
                      setCurrentPage((prev) => prev - 1)
                    }
                    className="p-2 rounded-lg border border-gray-200 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={20} />
                  </button>

                  <span className="px-4 py-2 text-sm font-medium">
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() =>
                      setCurrentPage((prev) => prev + 1)
                    }
                    className="p-2 rounded-lg border border-gray-200 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>

              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
}

export default Posts;
