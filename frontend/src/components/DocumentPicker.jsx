import { useRef, useState } from "react";

const ACCEPTED_FILES = ".txt,.md,.pdf,.docx";

function describeFiles(files, emptyText) {
  if (!files?.length) return emptyText;
  if (files.length === 1) return files[0].name;
  return `${files.length} files selected`;
}

export default function DocumentPicker({
  id,
  title,
  helper,
  icon,
  multiple = false,
  files,
  onFilesChange,
}) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const updateFiles = (fileList) => {
    const nextFiles = Array.from(fileList || []);
    onFilesChange(multiple ? nextFiles : nextFiles.slice(0, 1));
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    updateFiles(event.dataTransfer.files);
  };

  return (
    <div
      className={`drop-zone ${isDragging ? "dragging" : ""}`}
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragEnter={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      aria-label={`${title}: choose a file`}
    >
      <input
        ref={inputRef}
        id={id}
        className="visually-hidden"
        type="file"
        accept={ACCEPTED_FILES}
        multiple={multiple}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => updateFiles(event.target.files)}
      />
      <span className="document-icon" aria-hidden="true">{icon}</span>
      <strong>{title}</strong>
      <span>{helper}</span>
      <small>{describeFiles(files, multiple ? "No files selected" : "No file selected")}</small>
    </div>
  );
}
