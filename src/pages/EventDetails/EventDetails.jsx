import {
  useEffect,
  useState,
  useCallback,
} from "react";

import {
  CalendarDays,
  Clock3,
  MapPin,
  UserRound,
  IndianRupee,
  ArrowRight,
  Video,
  Users,
  AlertCircle,
  ArrowLeft,
  Image as ImageIcon,
  FileText,
  PlayCircle,
  Download,
  ExternalLink,
  X,
  ChevronLeft,
  ChevronRight,
  Files,
} from "lucide-react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import api from "../../services/api";

import "./EventDetails.css";


// =========================================================
// EVENT STATUS
// =========================================================

const calculateEventStatus = (
  eventDate,
  startTime,
  endTime
) => {
  if (!eventDate) {
    return "upcoming";
  }

  try {
    const date = String(eventDate).slice(0, 10);

    const start =
      String(startTime || "00:00:00").slice(0, 8);

    const end =
      String(endTime || "23:59:59").slice(0, 8);

    const startDate = new Date(
      `${date}T${start}+05:30`
    );

    const endDate = new Date(
      `${date}T${end}+05:30`
    );

    const now = new Date();

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime())
    ) {
      return "upcoming";
    }

    if (now < startDate) {
      return "upcoming";
    }

    if (
      now >= startDate &&
      now <= endDate
    ) {
      return "ongoing";
    }

    return "past";
  } catch (error) {
    console.error(
      "Status calculation error:",
      error
    );

    return "upcoming";
  }
};


// =========================================================
// BACKEND ORIGIN
// =========================================================

const getBackendOrigin = () => {
  const apiUrl =
    import.meta.env.VITE_API_URL ||
    "https://snict-backend.onrender.com/api";

  try {
    return new URL(apiUrl).origin;
  } catch {
    return "https://snict-backend.onrender.com";
  }
};


// =========================================================
// MEDIA URL
// =========================================================

const getMediaUrl = (url) => {
  if (!url) {
    return "";
  }

  const value = String(url).trim();

  if (!value) {
    return "";
  }

  if (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("blob:") ||
    value.startsWith("data:")
  ) {
    return value;
  }

  const backendOrigin =
    getBackendOrigin();

  if (value.startsWith("/")) {
    return `${backendOrigin}${value}`;
  }

  return `${backendOrigin}/${value}`;
};


// =========================================================
// MEDIA ARRAY
// =========================================================

const normalizeMediaArray = (value) => {
  return Array.isArray(value)
    ? value
    : [];
};


// =========================================================
// GET MEDIA URL
// =========================================================

const getMediaItemUrl = (item) => {
  if (!item) {
    return "";
  }

  if (typeof item === "string") {
    return getMediaUrl(item);
  }

  return getMediaUrl(
    item.url ||
      item.secure_url ||
      item.secureUrl ||
      item.file_url ||
      item.fileUrl ||
      item.path ||
      item.image_url ||
      item.imageUrl ||
      item.video_url ||
      item.videoUrl ||
      item.document_url ||
      item.documentUrl ||
      item.youtube_url ||
      item.youtubeUrl ||
      item.cloudinary_url ||
      item.cloudinaryUrl
  );
};


// =========================================================
// GET MEDIA NAME
//
// IMPORTANT:
// Admin document title/name gets priority.
// =========================================================

const getMediaItemName = (
  item,
  fallback = "Event Media"
) => {
  if (!item) {
    return fallback;
  }

  if (typeof item === "string") {
    const parts = item.split("/");

    return (
      parts[parts.length - 1] ||
      fallback
    );
  }

  return (
    item.title ||
    item.name ||
    item.file_name ||
    item.fileName ||
    item.original_name ||
    item.originalName ||
    item.filename ||
    item.public_id ||
    fallback
  );
};


// =========================================================
// FILE SIZE
// =========================================================

const formatFileSize = (bytes) => {
  if (
    bytes === null ||
    bytes === undefined ||
    bytes === ""
  ) {
    return "";
  }

  const size = Number(bytes);

  if (
    Number.isNaN(size) ||
    size <= 0
  ) {
    return "";
  }

  const units = [
    "B",
    "KB",
    "MB",
    "GB",
  ];

  let value = size;
  let index = 0;

  while (
    value >= 1024 &&
    index < units.length - 1
  ) {
    value /= 1024;
    index++;
  }

  return `${value.toFixed(
    value >= 10 || index === 0
      ? 0
      : 1
  )} ${units[index]}`;
};


// =========================================================
// FILE EXTENSION
// =========================================================

const getFileExtension = (name) => {
  if (!name) {
    return "";
  }

  const cleanName =
    String(name).split("?")[0];

  const parts =
    cleanName.split(".");

  if (parts.length < 2) {
    return "";
  }

  return (
    parts[parts.length - 1] || ""
  ).toUpperCase();
};


// =========================================================
// DOCUMENT TYPE
// =========================================================

const getDocumentType = (document) => {
  const type =
    document?.file_type ||
    document?.fileType;

  if (type) {
    return String(type)
      .split("/")
      .pop()
      .toUpperCase();
  }

  const name =
    getMediaItemName(
      document,
      "Document"
    );

  const extension =
    getFileExtension(name);

  if (
    extension === "DOC" ||
    extension === "DOCX"
  ) {
    return "WORD";
  }

  if (
    extension === "PPT" ||
    extension === "PPTX"
  ) {
    return "POWERPOINT";
  }

  if (
    extension === "XLS" ||
    extension === "XLSX"
  ) {
    return "EXCEL";
  }

  if (extension) {
    return extension;
  }

  return "DOCUMENT";
};


// =========================================================
// YOUTUBE VIDEO ID
// =========================================================

const getYouTubeVideoId = (value) => {
  if (!value) {
    return "";
  }

  const url = String(value).trim();

  if (
    /^[A-Za-z0-9_-]{11}$/.test(url)
  ) {
    return url;
  }

  try {
    const parsed = new URL(url);

    const hostname =
      parsed.hostname
        .replace(/^www\./, "")
        .toLowerCase();

    if (
      hostname === "youtube.com" ||
      hostname === "m.youtube.com"
    ) {
      const watchId =
        parsed.searchParams.get("v");

      if (watchId) {
        return watchId;
      }

      const embed =
        parsed.pathname.match(
          /^\/embed\/([^/?]+)/
        );

      if (embed?.[1]) {
        return embed[1];
      }

      const shorts =
        parsed.pathname.match(
          /^\/shorts\/([^/?]+)/
        );

      if (shorts?.[1]) {
        return shorts[1];
      }

      const live =
        parsed.pathname.match(
          /^\/live\/([^/?]+)/
        );

      if (live?.[1]) {
        return live[1];
      }
    }

    if (hostname === "youtu.be") {
      return (
        parsed.pathname
          .split("/")
          .filter(Boolean)[0] || ""
      );
    }
  } catch {
    // fallback
  }

  const match =
    url.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
    );

  return match?.[1] || "";
};


const getYouTubeEmbedUrl = (value) => {
  const id =
    getYouTubeVideoId(value);

  if (!id) {
    return "";
  }

  return `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1`;
};


// =========================================================
// COMPONENT
// =========================================================

function EventDetails() {
  const { id } = useParams();

  const navigate =
    useNavigate();


  // =======================================================
  // EVENT
  // =======================================================

  const [
    event,
    setEvent,
  ] = useState(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState("");


  // =======================================================
  // MEDIA
  // =======================================================

  const [
    gallery,
    setGallery,
  ] = useState([]);

  const [
    videos,
    setVideos,
  ] = useState([]);

  const [
    documents,
    setDocuments,
  ] = useState([]);

  const [
    mediaLoading,
    setMediaLoading,
  ] = useState(false);

  const [
    mediaError,
    setMediaError,
  ] = useState("");


  // =======================================================
  // MEDIA TAB
  // =======================================================

  const [
    activeMediaTab,
    setActiveMediaTab,
  ] = useState("gallery");


  // =======================================================
  // LIGHTBOX
  // =======================================================

  const [
    lightboxOpen,
    setLightboxOpen,
  ] = useState(false);

  const [
    activeImageIndex,
    setActiveImageIndex,
  ] = useState(0);


  // =======================================================
  // VIDEO MODAL
  // =======================================================

  const [
    videoModalOpen,
    setVideoModalOpen,
  ] = useState(false);

  const [
    activeVideo,
    setActiveVideo,
  ] = useState(null);


  // =======================================================
  // LOAD EVENT
  // =======================================================

  useEffect(() => {
    if (!id) {
      setError("Invalid event.");
      setLoading(false);
      return;
    }

    loadEvent();
  }, [id]);


  // =======================================================
  // LOAD EVENT + MEDIA
  // =======================================================

  const loadEvent = async () => {
    try {
      setLoading(true);
      setMediaLoading(true);
      setError("");
      setMediaError("");

      const [
        eventResponse,
        mediaResponse,
      ] = await Promise.allSettled([
        api.get(`/events/${id}`),
        api.get(`/events/${id}/media`),
      ]);


      // ===================================================
      // EVENT
      // ===================================================

      if (
        eventResponse.status ===
        "rejected"
      ) {
        throw eventResponse.reason;
      }

      const eventData =
        eventResponse.value?.data;

      if (
        !eventData?.success ||
        !eventData?.event
      ) {
        setError(
          "Event not found."
        );
        return;
      }

      const backendEvent =
        eventData.event;

      const status =
        calculateEventStatus(
          backendEvent.event_date,
          backendEvent.start_time,
          backendEvent.end_time
        );


      // ===================================================
      // DEFAULT MEDIA
      // ===================================================

      let eventGallery =
        normalizeMediaArray(
          backendEvent.gallery
        );

      let eventVideos =
        normalizeMediaArray(
          backendEvent.videos
        );

      let eventDocuments =
        normalizeMediaArray(
          backendEvent.documents
        );


      // ===================================================
      // MEDIA API
      // ===================================================

      if (
        mediaResponse.status ===
        "fulfilled"
      ) {
        const response =
          mediaResponse.value?.data;

        /*
          Backend currently returns:

          {
            success: true,
            event: {...},
            gallery: [...],
            videos: [...],
            documents: [...]
          }
        */

        let mediaData =
          response || {};

        if (
          mediaData.data
        ) {
          mediaData =
            mediaData.data;
        }

        if (
          mediaData.media
        ) {
          mediaData =
            mediaData.media;
        }

        if (
          mediaData.event &&
          !Array.isArray(
            mediaData.event
          )
        ) {
          if (
            mediaData.event.gallery ||
            mediaData.event.videos ||
            mediaData.event.documents
          ) {
            mediaData =
              mediaData.event;
          }
        }


        // Gallery

        if (
          Array.isArray(
            mediaData.gallery
          )
        ) {
          eventGallery =
            mediaData.gallery;
        } else if (
          Array.isArray(
            mediaData.images
          )
        ) {
          eventGallery =
            mediaData.images;
        }


        // Videos

        if (
          Array.isArray(
            mediaData.videos
          )
        ) {
          eventVideos =
            mediaData.videos;
        }


        // Documents

        if (
          Array.isArray(
            mediaData.documents
          )
        ) {
          eventDocuments =
            mediaData.documents;
        } else if (
          Array.isArray(
            mediaData.files
          )
        ) {
          eventDocuments =
            mediaData.files;
        }
      } else {
        console.warn(
          "Event media endpoint unavailable:",
          mediaResponse.reason
        );

        setMediaError(
          "Event media could not be loaded."
        );
      }


      // ===================================================
      // SET MEDIA
      // ===================================================

      setGallery(
        eventGallery
      );

      setVideos(
        eventVideos
      );

      setDocuments(
        eventDocuments
      );


      // ===================================================
      // DEFAULT TAB
      // ===================================================

      if (
        eventGallery.length > 0
      ) {
        setActiveMediaTab(
          "gallery"
        );
      } else if (
        eventVideos.length > 0
      ) {
        setActiveMediaTab(
          "videos"
        );
      } else {
        setActiveMediaTab(
          "documents"
        );
      }


      // ===================================================
      // SET EVENT
      // ===================================================

      setEvent({
        ...backendEvent,
        status,
        gallery:
          eventGallery,
        videos:
          eventVideos,
        documents:
          eventDocuments,
      });
    } catch (error) {
      console.error(
        "Event details error:",
        error
      );

      if (
        error.response?.status ===
        404
      ) {
        setError(
          "This event could not be found."
        );
      } else {
        setError(
          error.response?.data?.message ||
          "Unable to load event."
        );
      }
    } finally {
      setLoading(false);
      setMediaLoading(false);
    }
  };


  // =======================================================
  // DATE
  // =======================================================

  const formatDate = (date) => {
    if (!date) {
      return "Date not available";
    }

    const value =
      String(date).slice(0, 10);

    const parts =
      value.split("-");

    if (
      parts.length !== 3
    ) {
      return value;
    }

    const [
      year,
      month,
      day,
    ] = parts;

    const dateObject =
      new Date(
        Number(year),
        Number(month) - 1,
        Number(day)
      );

    return dateObject.toLocaleDateString(
      "en-IN",
      {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
      }
    );
  };


  // =======================================================
  // TIME
  // =======================================================

  const formatTime = (time) => {
    if (!time) {
      return "";
    }

    const value =
      String(time).slice(0, 5);

    const parts =
      value.split(":");

    if (
      parts.length < 2
    ) {
      return value;
    }

    let hour =
      Number(parts[0]);

    const minute =
      parts[1];

    if (
      Number.isNaN(hour)
    ) {
      return value;
    }

    const suffix =
      hour >= 12
        ? "PM"
        : "AM";

    hour =
      hour % 12 || 12;

    return `${hour}:${minute} ${suffix}`;
  };


  // =======================================================
  // GALLERY
  // =======================================================

  const openLightbox = (
    index
  ) => {
    if (
      gallery.length === 0
    ) {
      return;
    }

    setActiveImageIndex(
      index
    );

    setLightboxOpen(true);
  };


  const closeLightbox = () => {
    setLightboxOpen(false);
  };


  const previousImage =
    useCallback(() => {
      if (
        gallery.length === 0
      ) {
        return;
      }

      setActiveImageIndex(
        (current) =>
          current === 0
            ? gallery.length - 1
            : current - 1
      );
    }, [
      gallery.length,
    ]);


  const nextImage =
    useCallback(() => {
      if (
        gallery.length === 0
      ) {
        return;
      }

      setActiveImageIndex(
        (current) =>
          current ===
          gallery.length - 1
            ? 0
            : current + 1
      );
    }, [
      gallery.length,
    ]);


  // =======================================================
  // KEYBOARD
  // =======================================================

  useEffect(() => {
    if (
      !lightboxOpen &&
      !videoModalOpen
    ) {
      return;
    }

    const handleKeyDown = (
      event
    ) => {
      if (
        event.key ===
        "Escape"
      ) {
        setLightboxOpen(false);
        setVideoModalOpen(false);
        setActiveVideo(null);
      }

      if (
        lightboxOpen &&
        event.key ===
        "ArrowLeft"
      ) {
        previousImage();
      }

      if (
        lightboxOpen &&
        event.key ===
        "ArrowRight"
      ) {
        nextImage();
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [
    lightboxOpen,
    videoModalOpen,
    previousImage,
    nextImage,
  ]);


  // =======================================================
  // VIDEO
  // =======================================================

  const openVideo = (
    video
  ) => {
    const url =
      getMediaItemUrl(
        video
      ) ||
      video?.youtube_url ||
      video?.youtubeUrl ||
      video?.video_url ||
      video?.videoUrl;

    if (!url) {
      alert(
        "Video URL is not available."
      );
      return;
    }

    setActiveVideo(
      video
    );

    setVideoModalOpen(
      true
    );
  };


  const closeVideo = () => {
    setVideoModalOpen(false);
    setActiveVideo(null);
  };


  // =======================================================
  // REGISTRATION
  // =======================================================

  const handleRegistration = () => {
    if (!event) {
      return;
    }

    if (
      event.status ===
      "past"
    ) {
      alert(
        "Registration for this event is closed."
      );
      return;
    }

    if (
      event.status ===
      "ongoing"
    ) {
      alert(
        "Registration is closed because this event is currently ongoing."
      );
      return;
    }

    if (
      event.booking_enabled !==
      true
    ) {
      alert(
        "Registration is currently unavailable for this event."
      );
      return;
    }

    const availableSlots =
      event.available_slots !==
        null &&
      event.available_slots !==
        undefined
        ? Number(
            event.available_slots
          )
        : null;

    if (
      availableSlots !== null &&
      availableSlots <= 0
    ) {
      alert(
        "This event is fully booked."
      );
      return;
    }

    navigate(
      `/events/registration/${id}`,
      {
        state: {
          eventId:
            event.id || id,

          eventTitle:
            event.title,

          eventPrice:
            Number(
              event.price || 0
            ),
        },
      }
    );
  };


  // =======================================================
  // LOADING
  // =======================================================

  if (loading) {
    return (
      <main
        className="event-details-page"
      >
        <div
          className="event-details-loading"
        >
          <div
            className="event-details-spinner"
          />

          <p>
            Loading event...
          </p>
        </div>
      </main>
    );
  }


  // =======================================================
  // ERROR
  // =======================================================

  if (
    error ||
    !event
  ) {
    return (
      <main
        className="event-details-page"
      >
        <div
          className="event-details-error"
        >
          <div
            className="event-error-icon"
          >
            <AlertCircle
              size={30}
            />
          </div>

          <span>
            SNICT EVENTS
          </span>

          <h1>
            Event Not Found
          </h1>

          <p>
            {error ||
              "The requested event is not available."}
          </p>

          <Link
            to="/events"
            className="event-error-back"
          >
            <ArrowLeft
              size={17}
            />

            Back to Events
          </Link>
        </div>
      </main>
    );
  }


  // =======================================================
  // EVENT VALUES
  // =======================================================

  const eventPrice =
    Number(
      event.price || 0
    );

  const isPast =
    event.status ===
    "past";

  const isOngoing =
    event.status ===
    "ongoing";

  const bookingEnabled =
    event.booking_enabled ===
    true;

  const maxSlots =
    event.max_slots !==
      null &&
    event.max_slots !==
      undefined
      ? Number(
          event.max_slots
        )
      : null;

  const availableSlots =
    event.available_slots !==
      null &&
    event.available_slots !==
      undefined
      ? Number(
          event.available_slots
        )
      : null;

  const isFull =
    availableSlots !== null &&
    availableSlots <= 0;


  // =======================================================
  // ACTIVE IMAGE
  // =======================================================

  const activeImage =
    gallery[
      activeImageIndex
    ];

  const activeImageUrl =
    activeImage
      ? getMediaItemUrl(
          activeImage
        )
      : "";


  // =======================================================
  // RENDER
  // =======================================================

  return (
    <main
      className="event-details-page"
    >

      {/* =================================================
          HERO
      ================================================= */}

      <section
        className="event-details-hero"
      >

        <div
          className="event-details-hero-background"
        >
          <div />
          <div />
        </div>


        <div
          className="event-details-image"
        >
          {event.image_url ? (
            <img
              src={getMediaUrl(
                event.image_url
              )}
              alt={
                event.title
              }
              onError={(e) => {
                e.currentTarget.style.display =
                  "none";

                e.currentTarget.parentElement.classList.add(
                  "image-error"
                );
              }}
            />
          ) : (
            <div
              className="event-details-image-placeholder"
            >
              <CalendarDays
                size={70}
              />
            </div>
          )}
        </div>


        <div
          className="event-details-intro"
        >

          <div
            className="event-details-badges"
          >
            <span
              className={`event-details-status ${event.status}`}
            >
              <span />

              {event.status}
            </span>

            <span
              className="event-details-type"
            >
              {event.event_type ||
                "EVENT"}
            </span>
          </div>


          <h1>
            {event.title}
          </h1>


          {event.doctor_name && (
            <div
              className="event-details-doctor"
            >
              <div
                className="event-doctor-icon"
              >
                <UserRound
                  size={19}
                />
              </div>

              <div>
                <strong>
                  {event.doctor_name}
                </strong>

                {event.specialization && (
                  <span>
                    {
                      event.specialization
                    }
                  </span>
                )}
              </div>
            </div>
          )}

        </div>
      </section>


      {/* =================================================
          MAIN
      ================================================= */}

      <section
        className="event-details-container"
      >

        <div
          className="event-details-main"
        >

          {/* =================================================
              DESCRIPTION
          ================================================= */}

          <section
            className="event-description"
          >
            <span
              className="event-section-label"
            >
              ABOUT THE EVENT
            </span>

            <h2>
              Event Overview
            </h2>

            <p>
              {event.description ||
                "SNICT professional learning and cardiovascular education programme."}
            </p>
          </section>


          {/* =================================================
              EVENT INFORMATION
          ================================================= */}

          <section
            className="event-info-grid"
          >

            <div
              className="event-info-card"
            >
              <div
                className="event-info-icon"
              >
                <CalendarDays
                  size={20}
                />
              </div>

              <span>
                DATE
              </span>

              <strong>
                {formatDate(
                  event.event_date
                )}
              </strong>
            </div>


            <div
              className="event-info-card"
            >
              <div
                className="event-info-icon"
              >
                <Clock3
                  size={20}
                />
              </div>

              <span>
                TIME
              </span>

              <strong>
                {formatTime(
                  event.start_time
                )}

                {" - "}

                {formatTime(
                  event.end_time
                )}
              </strong>
            </div>


            <div
              className="event-info-card"
            >
              <div
                className="event-info-icon"
              >
                {event.event_mode ===
                "online" ? (
                  <Video
                    size={20}
                  />
                ) : (
                  <MapPin
                    size={20}
                  />
                )}
              </div>

              <span>
                {event.event_mode ===
                "online"
                  ? "MODE"
                  : "VENUE"}
              </span>

              <strong>
                {event.venue ||
                  event.event_mode ||
                  "Not specified"}
              </strong>
            </div>

          </section>


          {/* =================================================
              EXTRA INFORMATION
          ================================================= */}

          <section
            className="event-extra-info"
          >

            <div
              className="event-extra-item"
            >
              <span>
                EVENT MODE
              </span>

              <strong>
                {event.event_mode ===
                "online"
                  ? "Online"
                  : event.event_mode ===
                    "hybrid"
                    ? "Hybrid"
                    : "Offline"}
              </strong>
            </div>


            {event.doctor_name && (
              <div
                className="event-extra-item"
              >
                <span>
                  EXPERT
                </span>

                <strong>
                  {event.doctor_name}
                </strong>
              </div>
            )}


            {event.specialization && (
              <div
                className="event-extra-item"
              >
                <span>
                  SPECIALIZATION
                </span>

                <strong>
                  {
                    event.specialization
                  }
                </strong>
              </div>
            )}

          </section>


          {/* =================================================
              CAPACITY
          ================================================= */}

          {maxSlots !== null && (
            <section
              className="event-capacity-card"
            >
              <div
                className="event-capacity-icon"
              >
                <Users
                  size={21}
                />
              </div>

              <div>
                <span>
                  PARTICIPATION
                </span>

                <strong>
                  {availableSlots !==
                  null
                    ? `${availableSlots} seats available`
                    : `${maxSlots} participants maximum`}
                </strong>
              </div>
            </section>
          )}


          {/* =================================================
              EVENT MEDIA
          ================================================= */}

          <section
            className="event-media-section"
          >

            {/* =================================================
                MEDIA HEADER
            ================================================= */}

            <div
              className="event-media-header"
            >

              <div
                className="event-media-title"
              >
                <Files
                  size={20}
                />

                <span>
                  Event Media
                </span>
              </div>

              <div
                className="event-media-count"
              >
                {gallery.length +
                  videos.length +
                  documents.length}
              </div>

            </div>


            {/* =================================================
                ERROR
            ================================================= */}

            {mediaError && (
              <div
                className="event-media-error"
              >
                <AlertCircle
                  size={16}
                />

                <span>
                  {mediaError}
                </span>
              </div>
            )}


            {/* =================================================
                LOADING
            ================================================= */}

            {mediaLoading && (
              <div
                className="event-media-empty"
              >
                <div
                  className="event-details-spinner"
                />

                <strong>
                  Loading event media...
                </strong>
              </div>
            )}


            {!mediaLoading && (
              <>

                {/* =================================================
                    THREE MEDIA TABS
                ================================================= */}

                <div
                  className="event-media-tabs"
                  role="tablist"
                  aria-label="Event media"
                >

                  {/* GALLERY */}

                  <button
                    type="button"
                    role="tab"
                    aria-selected={
                      activeMediaTab ===
                      "gallery"
                    }
                    className={`event-media-tab ${
                      activeMediaTab ===
                      "gallery"
                        ? "active"
                        : ""
                    }`}
                    onClick={() =>
                      setActiveMediaTab(
                        "gallery"
                      )
                    }
                  >
                    <ImageIcon
                      size={18}
                    />

                    <span>
                      Gallery
                    </span>

                    <b>
                      {gallery.length}
                    </b>
                  </button>


                  {/* VIDEOS */}

                  <button
                    type="button"
                    role="tab"
                    aria-selected={
                      activeMediaTab ===
                      "videos"
                    }
                    className={`event-media-tab ${
                      activeMediaTab ===
                      "videos"
                        ? "active"
                        : ""
                    }`}
                    onClick={() =>
                      setActiveMediaTab(
                        "videos"
                      )
                    }
                  >
                    <PlayCircle
                      size={18}
                    />

                    <span>
                      Videos
                    </span>

                    <b>
                      {videos.length}
                    </b>
                  </button>


                  {/* DOCUMENTS */}

                  <button
                    type="button"
                    role="tab"
                    aria-selected={
                      activeMediaTab ===
                      "documents"
                    }
                    className={`event-media-tab ${
                      activeMediaTab ===
                      "documents"
                        ? "active"
                        : ""
                    }`}
                    onClick={() =>
                      setActiveMediaTab(
                        "documents"
                      )
                    }
                  >
                    <FileText
                      size={18}
                    />

                    <span>
                      Documents
                    </span>

                    <b>
                      {documents.length}
                    </b>
                  </button>

                </div>


                {/* =================================================
                    GALLERY CONTENT
                ================================================= */}

                {activeMediaTab ===
                  "gallery" && (
                  <div
                    className="event-media-block"
                  >

                    <div
                      className="event-media-block-header"
                    >
                      <div>
                        <ImageIcon
                          size={17}
                        />

                        <strong>
                          Gallery
                        </strong>
                      </div>

                      <span>
                        {gallery.length} Photos
                      </span>
                    </div>


                    {gallery.length >
                    0 ? (
                      <div
                        className="event-media-grid"
                      >

                        {gallery.map(
                          (
                            image,
                            index
                          ) => {
                            const imageUrl =
                              getMediaItemUrl(
                                image
                              );

                            if (
                              !imageUrl
                            ) {
                              return null;
                            }

                            return (
                              <button
                                type="button"
                                key={
                                  image.id ||
                                  image.public_id ||
                                  imageUrl ||
                                  index
                                }
                                className="event-gallery-item"
                                onClick={() =>
                                  openLightbox(
                                    index
                                  )
                                }
                              >

                                <img
                                  src={
                                    imageUrl
                                  }
                                  alt={getMediaItemName(
                                    image,
                                    `Event Gallery ${
                                      index + 1
                                    }`
                                  )}
                                  loading="lazy"
                                />

                                <span
                                  className="event-gallery-overlay"
                                >
                                  <ImageIcon
                                    size={27}
                                  />
                                </span>

                              </button>
                            );
                          }
                        )}

                      </div>
                    ) : (
                      <div
                        className="event-media-empty"
                      >
                        <ImageIcon
                          size={34}
                        />

                        <strong>
                          No gallery images
                        </strong>

                        <span>
                          No gallery images
                          have been added
                          yet.
                        </span>
                      </div>
                    )}

                  </div>
                )}


                {/* =================================================
                    VIDEOS CONTENT
                ================================================= */}

                {activeMediaTab ===
                  "videos" && (
                  <div
                    className="event-media-block"
                  >

                    <div
                      className="event-media-block-header"
                    >
                      <div>
                        <PlayCircle
                          size={17}
                        />

                        <strong>
                          Videos
                        </strong>
                      </div>

                      <span>
                        {videos.length} Videos
                      </span>
                    </div>


                    {videos.length >
                    0 ? (
                      <div
                        className="event-video-grid"
                      >

                        {videos.map(
                          (
                            video,
                            index
                          ) => {
                            const videoUrl =
                              getMediaItemUrl(
                                video
                              ) ||
                              video?.youtube_url ||
                              video?.youtubeUrl ||
                              video?.video_url ||
                              video?.videoUrl;

                            if (
                              !videoUrl
                            ) {
                              return null;
                            }

                            const youtubeId =
                              getYouTubeVideoId(
                                videoUrl
                              );

                            const youtubeEmbed =
                              getYouTubeEmbedUrl(
                                videoUrl
                              );

                            return (
                              <article
                                key={
                                  video.id ||
                                  video.public_id ||
                                  videoUrl ||
                                  index
                                }
                                className="event-video-card"
                              >

                                <div
                                  className="event-video-preview"
                                >

                                  {youtubeId ? (
                                    <iframe
                                      src={
                                        youtubeEmbed
                                      }
                                      title={getMediaItemName(
                                        video,
                                        `Event Video ${
                                          index + 1
                                        }`
                                      )}
                                      loading="lazy"
                                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                      allowFullScreen
                                    />
                                  ) : (
                                    <video
                                      src={
                                        videoUrl
                                      }
                                      preload="metadata"
                                      controls
                                      playsInline
                                    />
                                  )}

                                </div>


                                <div
                                  className="event-video-info"
                                >
                                  <h4>
                                    {getMediaItemName(
                                      video,
                                      `Event Video ${
                                        index + 1
                                      }`
                                    )}
                                  </h4>

                                  {video.description && (
                                    <p>
                                      {
                                        video.description
                                      }
                                    </p>
                                  )}

                                </div>

                              </article>
                            );
                          }
                        )}

                      </div>
                    ) : (
                      <div
                        className="event-media-empty"
                      >
                        <PlayCircle
                          size={34}
                        />

                        <strong>
                          No videos available
                        </strong>

                        <span>
                          No videos have
                          been added yet.
                        </span>
                      </div>
                    )}

                  </div>
                )}


                {/* =================================================
                    DOCUMENTS CONTENT
                ================================================= */}

                {activeMediaTab ===
                  "documents" && (
                  <div
                    className="event-media-block"
                  >

                    <div
                      className="event-media-block-header"
                    >
                      <div>
                        <FileText
                          size={17}
                        />

                        <strong>
                          Documents
                        </strong>
                      </div>

                      <span>
                        {documents.length} Files
                      </span>
                    </div>


                    {documents.length >
                    0 ? (
                      <div
                        className="event-document-list"
                      >

                        {documents.map(
                          (
                            document,
                            index
                          ) => {
                            const documentUrl =
                              getMediaItemUrl(
                                document
                              );

                            if (
                              !documentUrl
                            ) {
                              return null;
                            }


                            /*
                              IMPORTANT:

                              Admin's document title
                              is displayed first.

                              Backend:
                              event_documents.title
                              event_documents.file_name
                            */

                            const documentName =
                              document.title ||
                              document.name ||
                              document.file_name ||
                              document.fileName ||
                              document.original_name ||
                              document.originalName ||
                              `Event Document ${
                                index + 1
                              }`;

                            const documentType =
                              getDocumentType(
                                document
                              );

                            const documentSize =
                              document.file_size ||
                              document.fileSize ||
                              document.size;


                            return (
                              <div
                                key={
                                  document.id ||
                                  document.public_id ||
                                  documentUrl ||
                                  index
                                }
                                className="event-document-item"
                              >

                                {/* DOCUMENT ICON */}

                                <div
                                  className="event-document-icon"
                                >
                                  <FileText
                                    size={22}
                                  />
                                </div>


                                {/* DOCUMENT NAME */}

                                <div
                                  className="event-document-info"
                                >

                                  <strong>
                                    {
                                      documentName
                                    }
                                  </strong>

                                  <span>
                                    {
                                      documentType
                                    }

                                    {documentSize &&
                                      ` • ${formatFileSize(
                                        documentSize
                                      )}`}
                                  </span>

                                </div>


                                {/* OPEN */}

                                <a
                                  href={
                                    documentUrl
                                  }
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="event-document-btn"
                                >
                                  <ExternalLink
                                    size={15}
                                  />

                                  <span>
                                    Open
                                  </span>
                                </a>


                                {/* DOWNLOAD */}

                                <a
                                  href={
                                    documentUrl
                                  }
                                  download
                                  className="event-document-btn"
                                >
                                  <Download
                                    size={15}
                                  />

                                  <span>
                                    Download
                                  </span>
                                </a>

                              </div>
                            );
                          }
                        )}

                      </div>
                    ) : (
                      <div
                        className="event-media-empty"
                      >
                        <FileText
                          size={34}
                        />

                        <strong>
                          No documents available
                        </strong>

                        <span>
                          No documents have
                          been added yet.
                        </span>
                      </div>
                    )}

                  </div>
                )}

              </>
            )}

          </section>

        </div>


        {/* =================================================
            BOOKING CARD
        ================================================= */}

        <aside
          className="event-booking-card"
        >

          <div
            className="booking-card-label"
          >
            REGISTRATION
          </div>


          <div
            className="event-booking-price"
          >

            {eventPrice > 0 ? (
              <>
                <IndianRupee
                  size={27}
                />

                <strong>
                  {eventPrice.toLocaleString(
                    "en-IN"
                  )}
                </strong>
              </>
            ) : (
              <strong>
                FREE
              </strong>
            )}

          </div>


          <span
            className="booking-price-note"
          >
            {eventPrice > 0
              ? "Registration fee"
              : "No registration fee"}
          </span>


          {maxSlots !== null && (
            <div
              className="booking-capacity"
            >
              <Users
                size={16}
              />

              <span>
                {availableSlots !==
                null
                  ? `${availableSlots} of ${maxSlots} seats available`
                  : `Limited to ${maxSlots} participants`}
              </span>
            </div>
          )}


          {/* BOOKING */}

          {isPast ? (
            <div
              className="booking-closed-message"
            >
              <AlertCircle
                size={18}
              />

              <span>
                Registration closed
              </span>
            </div>
          ) : isOngoing ? (
            <div
              className="booking-closed-message"
            >
              <Clock3
                size={18}
              />

              <span>
                Event is currently ongoing
              </span>
            </div>
          ) : !bookingEnabled ? (
            <div
              className="booking-closed-message"
            >
              <AlertCircle
                size={18}
              />

              <span>
                Registration unavailable
              </span>
            </div>
          ) : isFull ? (
            <div
              className="booking-closed-message"
            >
              <Users
                size={18}
              />

              <span>
                Event fully booked
              </span>
            </div>
          ) : (
            <button
              type="button"
              className="event-book-btn event-registration-btn"
              onClick={
                handleRegistration
              }
            >
              <span>
                Register for Event
              </span>

              <ArrowRight
                size={18}
              />
            </button>
          )}


          <Link
            to="/events"
            className="back-events-link"
          >
            <ArrowLeft
              size={16}
            />

            Back to Events
          </Link>

        </aside>

      </section>


      {/* =================================================
          IMAGE LIGHTBOX
      ================================================= */}

      {lightboxOpen &&
        activeImageUrl && (
          <div
            className="event-lightbox"
            role="dialog"
            aria-modal="true"
            onClick={
              closeLightbox
            }
          >

            <div
              className="event-lightbox-content"
              onClick={(e) =>
                e.stopPropagation()
              }
            >

              <button
                type="button"
                className="event-lightbox-close"
                onClick={
                  closeLightbox
                }
                aria-label="Close gallery"
              >
                <X
                  size={21}
                />
              </button>


              {gallery.length > 1 && (
                <button
                  type="button"
                  className="event-lightbox-nav event-lightbox-prev"
                  onClick={
                    previousImage
                  }
                  aria-label="Previous image"
                >
                  <ChevronLeft
                    size={28}
                  />
                </button>
              )}


              <img
                src={
                  activeImageUrl
                }
                alt={getMediaItemName(
                  activeImage,
                  "Event Gallery"
                )}
              />


              {gallery.length > 1 && (
                <button
                  type="button"
                  className="event-lightbox-nav event-lightbox-next"
                  onClick={
                    nextImage
                  }
                  aria-label="Next image"
                >
                  <ChevronRight
                    size={28}
                  />
                </button>
              )}


              {gallery.length > 1 && (
                <div
                  className="event-lightbox-counter"
                >
                  {activeImageIndex + 1}
                  {" / "}
                  {gallery.length}
                </div>
              )}

            </div>
          </div>
        )}


      {/* =================================================
          VIDEO MODAL
      ================================================= */}

      {videoModalOpen &&
        activeVideo && (
          <div
            className="event-video-modal"
            role="dialog"
            aria-modal="true"
            onClick={
              closeVideo
            }
          >

            <div
              className="event-video-modal-content"
              onClick={(e) =>
                e.stopPropagation()
              }
            >

              <button
                type="button"
                className="event-lightbox-close"
                onClick={
                  closeVideo
                }
                aria-label="Close video"
              >
                <X
                  size={21}
                />
              </button>


              {getYouTubeVideoId(
                getMediaItemUrl(
                  activeVideo
                ) ||
                  activeVideo?.youtube_url ||
                  activeVideo?.youtubeUrl ||
                  activeVideo?.video_url ||
                  activeVideo?.videoUrl
              ) ? (
                <iframe
                  src={getYouTubeEmbedUrl(
                    getMediaItemUrl(
                      activeVideo
                    ) ||
                      activeVideo?.youtube_url ||
                      activeVideo?.youtubeUrl ||
                      activeVideo?.video_url ||
                      activeVideo?.videoUrl
                  )}
                  title={getMediaItemName(
                    activeVideo,
                    "Event Video"
                  )}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <video
                  src={getMediaItemUrl(
                    activeVideo
                  )}
                  controls
                  autoPlay
                  playsInline
                />
              )}

            </div>
          </div>
        )}

    </main>
  );
}


export default EventDetails;