import { useState, useEffect } from "react";
import { masterApi } from "../../../services/apiClient";

const UpdateModal = ({ course, onClose, onUpdate }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [courseId, setCourseId] = useState(course.courseId);
  const [courseName, setCourseName] = useState(course.courseName);
  const [duration, setDuration] = useState(course.duration);
  const [fee, setFee] = useState(course.fee);
  const [isOpen, setIsOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    if (isOpen) {
      const timeout = setTimeout(() => {
        setModalOpen(true);
      }, 50);
      return () => clearTimeout(timeout);
    } else {
      setModalOpen(false);
    }
  }, [isOpen]);

  useEffect(() => {
    setIsOpen(true);
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const response = await masterApi.put(
        `/course/update/${course.id}`,
        {
          courseId: courseId,
          courseName: courseName,
          courseDuration: duration,
          courseFee: fee,
        },
      );

      onUpdate();
      closeModal();
    } catch (error) {
      console.error("Error updating course:", error);
      if (
        error.response &&
        error.response.data &&
        error.response.data.errors &&
        error.response.data.errors.length > 0
      ) {
        const errorMessage = error.response.data.errors[0].message;
        setErrorMessage(errorMessage);
      } else {
        setErrorMessage(
          error.response.data.message ||
            "An error occurred while updating the course."
        );
      }
    }
  };

  const closeModal = () => {
    setIsOpen(false);
    setTimeout(onClose, 200);
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className={`fixed z-50 inset-0 flex items-center justify-center bg-gray-900 bg-opacity-50 p-4 sm:p-6 lg:p-8  ${
        onClose
          ? "opacity-100 bg-gray-900 bg-opacity-50"
          : "opacity-0 pointer-events-none"
      }`}
    >
      <div
        className={`bg-white w-full max-w-6xl rounded-lg shadow-lg overflow-hidden transform transition-transform duration-300  ${
          modalOpen ? "scale-100" : "scale-90"
        }`}
      >
        <div className="bg-gradient-to-r from-pink-500 to-red-500 px-4 py-3 sm:px-6">
          <h3 className="text-lg leading-6 font-medium text-white">
            Update Course
          </h3>
        </div>
        <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
          <form onSubmit={handleUpdate}>
            <div className="sm:items-start">
              <div className="mb-4">
                <label
                  htmlFor="courseId"
                  className="block text-sm font-medium text-gray-700"
                >
                  Course ID
                </label>
                <input
                  type="text"
                  id="courseId"
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  className="mt-1 px-4 py-1 border border-gray-300 rounded-md w-full focus:outline-none focus:border-yellow-500 transition duration-150 ease-in-out"
                />
              </div>
              <div className="mb-4">
                <label
                  htmlFor="courseName"
                  className="block text-sm font-medium text-gray-700"
                >
                  Course Name
                </label>
                <input
                  type="text"
                  id="courseName"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  className="mt-1 px-4 py-1 border border-gray-300 rounded-md w-full focus:outline-none focus:border-yellow-500 transition duration-150 ease-in-out"
                />
              </div>
              <div className="mb-4">
                <label
                  htmlFor="duration"
                  className="block text-sm font-medium text-gray-700"
                >
                  Duration
                </label>
                <input
                  type="text"
                  id="duration"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="mt-1 px-4 py-1 border border-gray-300 rounded-md w-full focus:outline-none focus:border-yellow-500 transition duration-150 ease-in-out"
                />
              </div>
              <div className="mb-4">
                <label
                  htmlFor="fee"
                  className="block text-sm font-medium text-gray-700"
                >
                  Fee
                </label>
                <input
                  type="number"
                  id="fee"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  className="mt-1 px-4 py-1 border border-gray-300 rounded-md w-full focus:outline-none focus:border-yellow-500 transition duration-150 ease-in-out"
                />
              </div>
            </div>
            {errorMessage && (
              <div
                className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4"
                role="alert"
              >
                <p className="font-bold">Error:</p>
                <p>{errorMessage}</p>
              </div>
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={closeModal}
                className="mr-4 inline-flex justify-center items-center px-4 py-1.5 border border-transparent rounded-md shadow-sm text-base font-medium bg-gray-200 text-gray-800 hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition duration-150 ease-in-out"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex justify-center items-center px-4 py-1.5 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition duration-150 ease-in-out"
              >
                Update
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UpdateModal;
