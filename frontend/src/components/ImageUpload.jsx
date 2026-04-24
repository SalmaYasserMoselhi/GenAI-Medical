import { useRef } from "react";

export default function ImageUpload({ onImageReady, currentImage }) {
  const inputRef = useRef(null);

  function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result.split(",")[1];
      onImageReady(base64);
    };
    reader.readAsDataURL(file);
  }

  function clear() {
    onImageReady(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="image-upload">
      <label className="upload-label">
        📎 Attach MRI / Scan
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleFile}
          style={{ display: "none" }}
        />
      </label>
      {currentImage && (
        <div className="preview">
          <img src={`data:image/jpeg;base64,${currentImage}`} alt="preview" />
          <button onClick={clear} className="clear-btn">✕ Remove</button>
        </div>
      )}
    </div>
  );
}
