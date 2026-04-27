saveKey = 'bookjournal_books';

// all the available cover colors, just a name -> hex value mapping
// navy is the default one so thats probably the most important one here
coverColors = {
  "crimson":    "#7a2323",
  "navy":       "#1d2e4a",
  "forest":     "#2c4a35",
  "ochre":      "#8a6220",
  "plum":       "#4a2255",
  "slate":      "#354050",
  "terracotta": "#8a3a22",
  "sage":       "#4a6050",
  "charcoal":   "#2e2e2e",
  "burgundy":   "#5c1a1a",
  "teal":       "#1a4a4a",
  "rust":       "#7a3a18",
};

// global state
// starRating = how many stars the user picked (0 means no rating)
// pickedColor = the color name string, defaults to navy
// imageInBase64 = if they upload a file we store it here as a base64 string
// imageTabSelected = either 'url' or 'file' depending on which tab they picked
starRating = 0;
pickedColor = 'navy';
imageInBase64 = '';
imageTabSelected = 'url';

// ---- storage helpers ----

// grabs all the books from localStorage
// localStorage is the browsers built-in memory, it persists even after you close the tab
// we parse the JSON string back into an actual array
// if something goes wrong or its empty we just return [] so nothing breaks
function getBooksAll() {
  rawData = localStorage.getItem(saveKey);
  if (rawData !== null) {
    bookAll = JSON.parse(rawData);
    if (Array.isArray(bookAll)) {
      return bookAll;
    }
  }
  return [];
}

// saves the whole array of books back into localStorage as a JSON string
function saveBooksAll(totalBooks) {
  localStorage.setItem(saveKey, JSON.stringify(totalBooks));
}

// ---- small helper functions ----

// this one is really important - it escapes html special characters
// so people cant inject random html or scripts into the page through book titles etc.
// like if someone types <script>bad stuff</script> as their book title,
// this turns those into safe versions like &lt; and &gt; so they just show as text
// basically prevents xss attacks, always do this when putting user input into the DOM
function makeEscaped(input) {
  s = String(input == null ? '' : input);
  s = s.replace(/&/g, '&amp;');
  s = s.replace(/</g, '&lt;');
  s = s.replace(/>/g, '&gt;');
  s = s.replace(/"/g, '&quot;');
  return s;
}

// turns a number into a star string, like 3 becomes ★★★☆☆
function starCounting(n) {
  filledStars = '';
  emptyStars = '';
  i = 0;
  while (i < n) { filledStars += '★'; i++; }
  j = 0;
  while (j < (5 - n)) { emptyStars += '☆'; j++; }
  return filledStars + emptyStars;
}

// takes an ISO date string (like "2024-03-15T10:30:00.000Z") and returns
// something human readable like "Mar 15, 2024"
function getReadableDate(isoString) {
  if (!isoString) return '';
  d = new Date(isoString);
  monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return monthNames[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
}

// ---- build the cover html for a book object ----

// given a book object this builds the html for the cover
// returns an object with 3 things:
//   extraClass -> css class to add (either 'has-image' or 'color-cover')
//   styleAttr  -> inline style string (only used for color covers, like background:#1d2e4a)
//   innerHtml  -> the actual html that goes inside the cover div
// if the book has an image we show that, otherwise we fall back to the color
// stars go in the top right corner if there's a rating, otherwise we skip them
function getCoverHtml(bookObj) {
  colorHex = coverColors[bookObj.color];
  if (!colorHex) { colorHex = coverColors['navy']; }

  starsBlock = '';
  if (bookObj.rating && bookObj.rating > 0) {
    starsBlock = '<div class="cover-stars">' + starCounting(bookObj.rating) + '</div>';
  }

  autherBlock = '';
  if (bookObj.author && bookObj.author.length > 0) {
    autherBlock = '<div class="cover-author">' + makeEscaped(bookObj.author) + '</div>';
  }

  textWrap = '<div class="cover-text-wrap"><div class="cover-title">' + makeEscaped(bookObj.title) + '</div>' + autherBlock + '</div>';

  if (bookObj.image && bookObj.image.length > 0) {
    return {
      extraClass: 'has-image',
      styleAttr: '',
      innerHtml: '<img src="' + makeEscaped(bookObj.image) + '" alt="' + makeEscaped(bookObj.title) + '" loading="lazy" onerror="this.style.display=\'none\'" />' + starsBlock + textWrap
    };
  } else {
    return {
      extraClass: 'color-cover',
      styleAttr: 'background:' + colorHex,
      innerHtml: starsBlock + textWrap
    };
  }
}

// ---- show all books on index page ----

// renders the whole grid of book cards on the index page
// reads all books from storage, counts them, then builds a big html string
// note that we go backwards through the array so newest books show up first
// if there are no books we show an empty state message instead
function showGrid() {
  theGrid = document.getElementById('books-grid');
  if (!theGrid) return;

  bookAll = getBooksAll();
  countEl = document.getElementById('book-count');
  if (countEl) {
    countEl.textContent = bookAll.length + (bookAll.length !== 1 ? ' books' : ' book');
  }

  if (bookAll.length === 0) {
    theGrid.innerHTML = '<div class="empty-state"><p>The shelf is empty.</p><p><a href="addbook.html">Add your first book</a></p></div>';
    return;
  }

  html = '';
  i = bookAll.length - 1;
  while (i >= 0) {
    oneBook = bookAll[i];
    cover = getCoverHtml(oneBook);
    dateStr = getReadableDate(oneBook.date);

    descBlock = '';
    if (oneBook.description && oneBook.description.length > 0) {
      descBlock = '<p class="card-desc">' + makeEscaped(oneBook.description) + '</p>';
    }
    dateBlock = '';
    if (dateStr.length > 0) {
      dateBlock = '<p class="card-date">' + dateStr + '</p>';
    }

    html += '<article class="book-card">';
    html += '<div class="book-cover ' + cover.extraClass + '"';
    if (cover.styleAttr.length > 0) { html += ' style="' + cover.styleAttr + '"'; }
    html += '>' + cover.innerHtml + '</div>';
    html += '<div class="card-meta">' + descBlock + dateBlock;
    html += '<div class="card-actions"><button class="del-btn" onclick="deleteBook(' + i + ')">Delete</button></div>';
    html += '</div></article>';

    i--;
  }
  theGrid.innerHTML = html;
}

// ---- delete and clear ----

// deletes one book by its index in the array
// asks the user first with a confirm dialog so we dont accidentally delete something
// then splices it out and re-renders the grid
function deleteBook(idx) {
  if (!confirm('Are you sure you want to delete this book?')) return;
  allBooks = getBooksAll();
  allBooks.splice(idx, 1);
  saveBooksAll(allBooks);
  showGrid();
}

// clears the whole shelf, double checks with a confirm first
function clearShelf() {
  if (!confirm('This will delete ALL books from your shelf. Are you sure?')) return;
  saveBooksAll([]);
  showGrid();
}

// ---- export to .txt ----

// exports all books as a .txt file the user can save
// each book is separated by a --- divider so we can parse it back later
// uses the Blob API and a fake <a> click to trigger the download
// worth noting the IMAGE field can be a giant base64 string so the file can get large
function exportBooks() {
  allBooks = getBooksAll();
  if (allBooks.length === 0) {
    alert('There are no books to export!');
    return;
  }
  txtContent = '';
  ei = 0;
  while (ei < allBooks.length) {
    bk = allBooks[ei];
    txtContent += 'TITLE: ' + (bk.title || '') + '\n';
    txtContent += 'AUTHOR: ' + (bk.author || '') + '\n';
    txtContent += 'COLOR: ' + (bk.color || '') + '\n';
    txtContent += 'RATING: ' + (bk.rating || 0) + '\n';
    txtContent += 'DATE: ' + (bk.date || '') + '\n';
    txtContent += 'DESCRIPTION: ' + (bk.description || '') + '\n';
    txtContent += 'IMAGE: ' + (bk.image || '') + '\n';
    if (ei < allBooks.length - 1) { txtContent += '\n---\n'; }
    ei++;
  }
  tempLink = document.createElement('a');
  tempLink.href = URL.createObjectURL(new Blob([txtContent], { type: 'text/plain' }));
  tempLink.download = 'books.txt';
  document.body.appendChild(tempLink);
  tempLink.click();
  document.body.removeChild(tempLink);
}

// ---- import from .txt ----

// parses the .txt file format back into book objects
// splits on the --- separator then loops through each block
// uses a small regex helper (getField) to grab each field value by its label name
// if a block doesnt have a TITLE we skip it, its probably blank
function readingTxtFile(rawText) {
  bloks = rawText.split(/\n---\n?/);
  booksFromFile = [];
  b = 0;
  while (b < bloks.length) {
    oneBlock = bloks[b];
    if (oneBlock.trim().length === 0) { b++; continue; }

    getField = function(fieldName, blockText) {
      re = new RegExp('^' + fieldName + ': ?(.*)', 'm');
      matchResult = blockText.match(re);
      if (matchResult) { return matchResult[1].trim(); }
      return '';
    };

    titleVal = getField('TITLE', oneBlock);
    if (titleVal.length === 0) { b++; continue; }

    booksFromFile.push({
      title:       titleVal,
      author:      getField('AUTHOR', oneBlock),
      color:       getField('COLOR', oneBlock),
      rating:      parseInt(getField('RATING', oneBlock)) || 0,
      date:        getField('DATE', oneBlock),
      description: getField('DESCRIPTION', oneBlock),
      image:       getField('IMAGE', oneBlock),
    });
    b++;
  }
  return booksFromFile;
}

// handles the file input when user picks a .txt to import
// uses FileReader to read it async, then calls readingTxtFile to parse it
// overwrites everything in storage with the imported books
function importing(inputEl) {
  theFile = inputEl.files[0];
  if (!theFile) return;
  reader = new FileReader();
  reader.onload = function(e) {
    saveBooksAll(readingTxtFile(e.target.result));
    showGrid();
    alert('Books imported!');
  };
  reader.readAsText(theFile);
  inputEl.value = '';
}

// ---- add book page: color swatches ----

// builds the color picker grid dynamically from the coverColors object
// for each color we make a radio input and a colored square span
// when you pick one it updates pickedColor and refreshes the preview
// also clears any uploaded image because you cant have both at the same time
function buildColorsGrid() {
  theColorGrid = document.getElementById('color-grid');
  if (!theColorGrid) return;
  colorNamesAll = Object.keys(coverColors);
  ci = 0;
  while (ci < colorNamesAll.length) {
    colorName = colorNamesAll[ci];
    lable = document.createElement('label');
    lable.className = 'color-swatch';
    inp = document.createElement('input');
    inp.type = 'radio';
    inp.name = 'color';
    inp.value = colorName;
    if (colorName === pickedColor) { inp.checked = true; }
    inp.addEventListener('change', (function(n) {
      return function() {
        pickedColor = n;
        imageInBase64 = '';
        urlInputField = document.getElementById('img-url-input');
        if (urlInputField) { urlInputField.value = ''; }
        refreshPreview();
      };
    })(colorName));
    swatchFace = document.createElement('span');
    swatchFace.className = 'swatch-face';
    swatchFace.style.background = coverColors[colorName];
    lable.appendChild(inp);
    lable.appendChild(swatchFace);
    theColorGrid.appendChild(lable);
    ci++;
  }
}

// ---- add book page: star rating ----

// makes the 5 star buttons dynamically
// clicking a star sets the rating to that number
// clicking the same star again toggles back to 0 (no rating)
// after clicking we call syncStarColors to visually update which stars are filled
function buildStarRow() {
  starRowEl = document.getElementById('star-row');
  if (!starRowEl) return;
  si = 1;
  while (si <= 5) {
    starBtn = document.createElement('button');
    starBtn.type = 'button';
    starBtn.className = 'star-btn';
    starBtn.dataset.val = si;
    starBtn.textContent = '★';
    starBtn.addEventListener('click', (function(val) {
      return function() {
        if (starRating === val) { starRating = 0; } else { starRating = val; }
        syncStarColors();
        refreshPreview();
      };
    })(si));
    starRowEl.appendChild(starBtn);
    si++;
  }
}

// loops through all star buttons and adds or removes the 'active' class based on the current rating
// active = golden, inactive = grey
function syncStarColors() {
  allStarBtns = document.querySelectorAll('#star-row .star-btn');
  bi = 0;
  while (bi < allStarBtns.length) {
    val = parseInt(allStarBtns[bi].dataset.val);
    if (val <= starRating) { allStarBtns[bi].classList.add('active'); }
    else { allStarBtns[bi].classList.remove('active'); }
    bi++;
  }
}

// ---- add book page: image radio toggles ----

// sets up the URL vs file upload tab switcher for cover images
// when you switch tabs we show/hide the right panel using the 'active' css class
// also handles the drag and drop zone - you can drag an image file onto it
// clicking the drop zone just triggers the hidden file input underneath it
function setupImageRadios() {
  urlRadio = document.getElementById('img-type-url');
  fileRadio = document.getElementById('img-type-file');
  if (!urlRadio || !fileRadio) return;

  urlRadio.addEventListener('change', function() {
    imageTabSelected = 'url';
    document.querySelector('[data-panel="url"]').classList.add('active');
    document.querySelector('[data-panel="file"]').classList.remove('active');
    refreshPreview();
  });

  fileRadio.addEventListener('change', function() {
    imageTabSelected = 'file';
    document.querySelector('[data-panel="url"]').classList.remove('active');
    document.querySelector('[data-panel="file"]').classList.add('active');
    refreshPreview();
  });

  dropZone = document.getElementById('file-drop');
  fileInputEl = document.getElementById('file-image-input');
  if (dropZone && fileInputEl) {
    dropZone.addEventListener('click', function() { fileInputEl.click(); });
    dropZone.addEventListener('dragover', function(e) { e.preventDefault(); });
    dropZone.addEventListener('drop', function(e) {
      e.preventDefault();
      droppedFile = e.dataTransfer.files[0];
      if (droppedFile && droppedFile.type.startsWith('image/')) { readImgFile(droppedFile); }
    });
    fileInputEl.addEventListener('change', function() {
      if (fileInputEl.files[0]) { readImgFile(fileInputEl.files[0]); }
    });
  }
}

// reads an image file and converts it to base64 using FileReader
// base64 lets us store the actual image data as a string in localStorage
// once its done we uncheck all the color radios and update the drop zone text to show the filename
function readImgFile(theFile) {
  reader = new FileReader();
  reader.onload = function(e) {
    imageInBase64 = e.target.result;
    allColorRadios = document.querySelectorAll('input[name="color"]');
    ri = 0;
    while (ri < allColorRadios.length) { allColorRadios[ri].checked = false; ri++; }
    dropZoneEl = document.getElementById('file-drop');
    if (dropZoneEl) { dropZoneEl.textContent = '✓ ' + theFile.name; }
    refreshPreview();
  };
  reader.readAsDataURL(theFile);
}

// ---- add book page: live preview ----

// this runs every time anything changes on the form
// it reads all the current field values, figures out which image source to use,
// builds a temporary book object, passes it to getCoverHtml, then updates the preview div
// the result is that the preview card on the right updates in real time as you type
// if the title is empty we show "Book title" with low opacity so it looks like a placeholder
function refreshPreview() {
  titleVal = '';
  titleField = document.getElementById('title');
  if (titleField) { titleVal = titleField.value.trim(); }

  autherVal = '';
  autherField = document.getElementById('author');
  if (autherField) { autherVal = autherField.value.trim(); }

  descVal = '';
  descField = document.getElementById('description');
  if (descField) { descVal = descField.value.trim(); }

  urlVal = '';
  urlField = document.getElementById('img-url-input');
  if (urlField) { urlVal = urlField.value.trim(); }

  imageSorce = '';
  if (imageTabSelected === 'url' && urlVal.length > 0) { imageSorce = urlVal; }
  else if (imageTabSelected === 'file' && imageInBase64.length > 0) { imageSorce = imageInBase64; }

  cover = getCoverHtml({
    title:  titleVal.length > 0 ? titleVal : 'Book title',
    author: autherVal,
    color:  pickedColor,
    rating: starRating,
    image:  imageSorce,
  });

  previewCoverEl = document.getElementById('preview-cover');
  if (previewCoverEl) {
    previewCoverEl.className = 'book-cover ' + cover.extraClass;
    if (cover.styleAttr.length > 0) { previewCoverEl.setAttribute('style', cover.styleAttr); }
    else { previewCoverEl.removeAttribute('style'); }
    previewCoverEl.innerHTML = cover.innerHtml;
    if (titleVal.length === 0) {
      previewTitle = previewCoverEl.querySelector('.cover-title');
      if (previewTitle) { previewTitle.style.opacity = '0.35'; }
    }
  }

  previewDescEl = document.getElementById('preview-desc');
  if (previewDescEl) {
    if (descVal.length > 0) {
      previewDescEl.textContent = descVal;
      previewDescEl.style.color = '';
      previewDescEl.style.fontStyle = '';
    } else {
      previewDescEl.textContent = 'Your notes will appear here…';
      previewDescEl.style.color = 'var(--ink-faint)';
      previewDescEl.style.fontStyle = 'italic';
    }
  }
}

// ---- add book page: save ----

// this runs when you click "Add to shelf"
// first it validates that theres actually a title (we need that at minimum)
// then it grabs all the form values, builds the book object, pushes it to storage
// after saving it resets the whole form back to defaults so you can add another book
// the reset part is a bit long because there's a lot of state to clear (colors, stars, image tabs etc)
function saveBook() {
  titleField = document.getElementById('title');
  titleVal = titleField ? titleField.value.trim() : '';

  if (titleVal.length === 0) {
    alert('Please enter a book title!');
    if (titleField) { titleField.focus(); }
    return;
  }

  urlVal = '';
  urlField = document.getElementById('img-url-input');
  if (urlField) { urlVal = urlField.value.trim(); }

  imageSorce = '';
  if (imageTabSelected === 'url' && urlVal.length > 0) { imageSorce = urlVal; }
  else if (imageTabSelected === 'file' && imageInBase64.length > 0) { imageSorce = imageInBase64; }

  autherField = document.getElementById('author');
  descField = document.getElementById('description');

  newBook = {
    title:       titleVal,
    author:      autherField ? autherField.value.trim() : '',
    color:       pickedColor,
    rating:      starRating,
    description: descField ? descField.value.trim() : '',
    date:        new Date().toISOString(),
    image:       imageSorce,
  };

  bookAll = getBooksAll();
  bookAll.push(newBook);
  saveBooksAll(bookAll);
  alert('Book added to shelf!');

  if (titleField) titleField.value = '';
  if (autherField) autherField.value = '';
  if (descField) descField.value = '';
  if (urlField) urlField.value = '';
  starRating = 0;
  pickedColor = 'navy';
  imageInBase64 = '';

  allColorRadios = document.querySelectorAll('input[name="color"]');
  ri = 0;
  while (ri < allColorRadios.length) {
    allColorRadios[ri].checked = allColorRadios[ri].value === 'navy';
    ri++;
  }

  dropZoneEl = document.getElementById('file-drop');
  if (dropZoneEl) { dropZoneEl.textContent = 'Click or drag an image here'; }

  imageTabSelected = 'url';
  urlRadio = document.getElementById('img-type-url');
  fileRadio = document.getElementById('img-type-file');
  if (urlRadio) urlRadio.checked = true;
  if (fileRadio) fileRadio.checked = false;
  urlPanel = document.querySelector('[data-panel="url"]');
  filePanel = document.querySelector('[data-panel="file"]');
  if (urlPanel) urlPanel.classList.add('active');
  if (filePanel) filePanel.classList.remove('active');

  syncStarColors();
  refreshPreview();
}

// ---- on page load ----

// runs once when the page finishes loading
// we check which page we're on by looking for specific elements
// if books-grid exists -> index.html, so render the grid
// if title input exists -> addbook.html, so set up all the form stuff
// this way we can share one js file across both pages without things breaking
window.addEventListener('DOMContentLoaded', function() {
  if (document.getElementById('books-grid')) {
    showGrid();
  }
  if (document.getElementById('title')) {
    buildColorsGrid();
    buildStarRow();
    setupImageRadios();
    refreshPreview();
  }
});
