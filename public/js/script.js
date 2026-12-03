// Famous Quotes Admin - asks before deleting so nothing gets removed by accident

let deleteLinks = document.querySelectorAll(".deleteLink");
for (let link of deleteLinks) {
  link.addEventListener("click", confirmDelete);
}

function confirmDelete(event) {
  if (!confirm(`Are you sure you want to delete ${this.dataset.name}?`)) {
    event.preventDefault();
  }
}
