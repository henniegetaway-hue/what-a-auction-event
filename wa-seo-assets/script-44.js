
let sellerPhotoPreviewRequest = 0;
function showSellerPreviewPhoto(photoNumber) {
  const preview = document.getElementById("sellerPreviewPhoto");
  if(!preview) return;

  const request = ++sellerPhotoPreviewRequest;
  const input = document.getElementById(photoNumber === 2 ? "sellerLotPhoto2" : "sellerLotPhoto1");
  const file = input?.files[0];
  preview.style.backgroundImage = "";
  preview.textContent = photoNumber === 2 ? "Choose Photo 2 to preview it." : "Your plant photo will appear here";
  if(!file) return;
  if(!file.type.startsWith("image/")){
    preview.textContent = "Please select a valid image.";
    return;
  }

  preview.textContent = "Loading photo…";
  const reader = new FileReader();
  const showError = () => {
    if(request === sellerPhotoPreviewRequest) preview.textContent = "Could not preview this image. Choose another photo.";
  };
  reader.onerror = showError;
  reader.onload = () => {
    if(request !== sellerPhotoPreviewRequest) return;
    const image = new Image();
    image.onerror = showError;
    image.onload = () => {
      if(request !== sellerPhotoPreviewRequest) return;
      Object.assign(preview.style, {
        backgroundImage: 'url("' + reader.result + '")',
        backgroundPosition: "center",
        backgroundSize: "contain",
        backgroundRepeat: "no-repeat"
      });
      preview.textContent = "";
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}
