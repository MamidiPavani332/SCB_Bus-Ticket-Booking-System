const $ = (selector) => document.querySelector(selector);
const today = new Date();
const dateInput = $("#travelDate");
dateInput.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
dateInput.value = dateInput.min;

const busTemplates = [
  {id:"RG101",name:"Orange Travels",type:"AC Sleeper (2+1)",depart:"21:30",arrive:"05:45",duration:"8h 15m",price:899,rating:"4.7",amenities:["Charging point","Blanket"]},
  {id:"RG102",name:"Skyline Express",type:"Volvo AC Seater",depart:"22:15",arrive:"06:30",duration:"8h 15m",price:1099,rating:"4.8",amenities:["Wi-Fi","Water bottle"]},
  {id:"RG103",name:"GreenWay Bus",type:"Non-AC Sleeper",depart:"20:00",arrive:"06:00",duration:"10h 00m",price:699,rating:"4.3",amenities:["Reading light","Blanket"]},
  {id:"RG104",name:"CityLink Travels",type:"AC Seater (2+2)",depart:"06:30",arrive:"14:15",duration:"7h 45m",price:799,rating:"4.5",amenities:["Charging point","Water bottle"]}
];
let currentBuses = [];
let selectedBus = null;
let selectedSeats = [];
let currentPassenger = null;
let currentBooking = null;
let toastTimer;

function getBookings(){ return JSON.parse(localStorage.getItem("routegoBookings") || "[]"); }
function saveBookings(bookings){ localStorage.setItem("routegoBookings", JSON.stringify(bookings)); }
function showToast(message){
  const toast = $("#toast"); toast.textContent = message; toast.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(()=>toast.classList.remove("show"),2600);
}
function formatDate(value){
  return new Date(value+"T00:00:00").toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
}
function escapeHTML(value){
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function getRoute(){ return `${$("#fromCity").value} → ${$("#toCity").value}`; }

$("#swapCities").addEventListener("click",()=>{
  const from=$("#fromCity"),to=$("#toCity"),temp=from.value;from.value=to.value;to.value=temp;
});
document.querySelectorAll(".quick-routes button").forEach(button=>{
  button.addEventListener("click",()=>{
    $("#fromCity").value=button.dataset.from;$("#toCity").value=button.dataset.to;
    $("#search").scrollIntoView({behavior:"smooth",block:"center"});
  });
});
$("#searchForm").addEventListener("submit",event=>{
  event.preventDefault();
  if($("#fromCity").value===$("#toCity").value){showToast("Please choose two different cities.");return;}
  const route=getRoute(),date=$("#travelDate").value;
  currentBuses=busTemplates.map((bus,index)=>({...bus,route,date,price:bus.price+(index*35)}));
  $("#resultsTitle").textContent=route;
  $("#resultsSubtitle").textContent=`${formatDate(date)} · ${currentBuses.length} demo buses found`;
  $("#resultCount").textContent=`${currentBuses.length} buses`;
  $("#results").classList.remove("hidden");
  renderBuses();$("#results").scrollIntoView({behavior:"smooth",block:"start"});
});
$("#sortBuses").addEventListener("change",renderBuses);

function renderBuses(){
  const sort=$("#sortBuses").value;
  const list=[...currentBuses];
  if(sort==="price")list.sort((a,b)=>a.price-b.price);
  if(sort==="departure")list.sort((a,b)=>a.depart.localeCompare(b.depart));
  $("#busList").innerHTML=list.map(bus=>`
    <article class="bus-card">
      <div class="bus-name"><div class="bus-logo"><i class="fa-solid fa-bus-simple"></i></div><div><h3>${escapeHTML(bus.name)}</h3><p>${escapeHTML(bus.type)}</p><p class="bus-meta"><i class="fa-solid fa-star"></i> ${bus.rating} · ${bus.amenities.join(" · ")}</p></div></div>
      <div class="timing"><div><b>${bus.depart}</b><small>${escapeHTML(bus.route.split(" → ")[0])}</small></div><div class="duration">${bus.duration}</div><div><b>${bus.arrive}</b><small>${escapeHTML(bus.route.split(" → ")[1])}</small></div></div>
      <div class="price-area"><small>Starting from</small><strong>₹${bus.price}</strong><small>per seat</small></div>
      <button class="book-btn" data-bus="${bus.id}">Select seats <i class="fa-solid fa-arrow-right"></i></button>
    </article>`).join("");
  document.querySelectorAll("[data-bus]").forEach(button=>button.addEventListener("click",()=>openSeatModal(button.dataset.bus)));
}

function openModal(step,html){
  $("#modalStep").textContent=step;
  $("#modalContent").innerHTML=html;
  $("#bookingModal").classList.remove("hidden");
  document.body.style.overflow="hidden";
}
function closeModal(){
  $("#bookingModal").classList.add("hidden");
  document.body.style.overflow="";
}
$("#closeModal").addEventListener("click",closeModal);
$("#bookingModal").addEventListener("click",event=>{if(event.target===$("#bookingModal"))closeModal();});
document.addEventListener("keydown",event=>{if(event.key==="Escape")closeModal();});

function openSeatModal(busId){
  selectedBus=currentBuses.find(bus=>bus.id===busId);selectedSeats=[];
  const booked=getBookings().filter(b=>b.busId===busId&&b.date===selectedBus.date&&!b.cancelled).flatMap(b=>b.seats);
  let rows="";
  for(let row=0;row<6;row++){
    rows+=`<div class="seat-row">`;
    for(let col=0;col<4;col++){
      const number=row*4+col+1,seat="S"+number,isBooked=booked.includes(seat);
      rows+=`<button type="button" class="seat ${isBooked?"booked":""}" data-seat="${seat}" ${isBooked?"disabled":""} aria-label="${seat} ${isBooked?"booked":"available"}">${seat}</button>`;
      if(col===1)rows+=`<span class="seat aisle"></span>`;
    }
    rows+=`</div>`;
  }
  openModal("STEP 1 OF 3",`
    <h2>Pick your perfect seat</h2><p class="modal-sub">${escapeHTML(selectedBus.name)} · ${escapeHTML(selectedBus.type)} · ${escapeHTML(selectedBus.route)}</p>
    <div class="bus-front"><i class="fa-solid fa-steering-wheel"></i> DRIVER</div>
    <div class="seat-map">${rows}</div>
    <div class="seat-legend"><span><i class="legend-box"></i> Available</span><span><i class="legend-box selected"></i> Selected</span><span><i class="legend-box booked"></i> Booked</span></div>
    <div class="seat-summary"><span>Selected: <strong id="selectedSeatText">None</strong></span><b id="seatFare">₹0</b></div>
    <div class="modal-actions"><button class="secondary-btn" id="seatCancel">Cancel</button><button class="primary-btn" id="seatContinue">Continue <i class="fa-solid fa-arrow-right"></i></button></div>`);
  document.querySelectorAll("[data-seat]").forEach(button=>button.addEventListener("click",()=>{
    const seat=button.dataset.seat;
    if(selectedSeats.includes(seat)){selectedSeats=selectedSeats.filter(item=>item!==seat);button.classList.remove("selected");}
    else if(selectedSeats.length<6){selectedSeats.push(seat);button.classList.add("selected");}
    else showToast("Maximum 6 seats can be selected.");
    $("#selectedSeatText").textContent=selectedSeats.length?selectedSeats.join(", "):"None";
    $("#seatFare").textContent=`₹${selectedSeats.length*selectedBus.price}`;
  }));
  $("#seatCancel").addEventListener("click",closeModal);
  $("#seatContinue").addEventListener("click",()=>{
    if(!selectedSeats.length){showToast("Please select at least one seat.");return;}
    openPassengerModal();
  });
}

function openPassengerModal(){
  openModal("STEP 2 OF 3",`
    <h2>Who's travelling?</h2><p class="modal-sub">Enter the lead passenger's details for this demo reservation.</p>
    <form id="passengerForm">
      <div class="form-grid">
        <label class="form-field full"><span>FULL NAME</span><input id="passName" name="name" placeholder="Enter passenger name" required minlength="2" maxlength="60"></label>
        <label class="form-field"><span>AGE</span><input id="passAge" name="age" type="number" min="1" max="100" placeholder="e.g. 21" required></label>
        <label class="form-field"><span>GENDER</span><select id="passGender" required><option value="">Select</option><option>Female</option><option>Male</option><option>Other</option></select></label>
        <label class="form-field full"><span>MOBILE NUMBER</span><input id="passPhone" type="tel" inputmode="numeric" pattern="[6-9][0-9]{9}" maxlength="10" placeholder="10-digit mobile number" required></label>
        <label class="form-field full"><span>EMAIL ADDRESS (OPTIONAL)</span><input id="passEmail" type="email" placeholder="name@example.com"></label>
      </div>
      <div class="fare-box">
        <div class="fare-line"><span>${selectedSeats.length} seat(s) × ₹${selectedBus.price}</span><b>₹${selectedSeats.length*selectedBus.price}</b></div>
        <div class="fare-line"><span>Demo convenience fee</span><b>₹20</b></div>
        <div class="fare-line total"><span>Total demo fare</span><b>₹${selectedSeats.length*selectedBus.price+20}</b></div>
      </div>
      <div class="demo-alert"><i class="fa-solid fa-circle-info"></i> Academic demonstration only. No real payment will be collected and no actual bus ticket is issued.</div>
      <div class="modal-actions"><button type="button" class="secondary-btn" id="passBack">Back</button><button type="submit" class="primary-btn">Review booking <i class="fa-solid fa-arrow-right"></i></button></div>
    </form>`);
  $("#passBack").addEventListener("click",()=>openSeatModal(selectedBus.id));
  $("#passengerForm").addEventListener("submit",event=>{
    event.preventDefault();
    currentPassenger={name:$("#passName").value.trim(),age:Number($("#passAge").value),gender:$("#passGender").value,phone:$("#passPhone").value,email:$("#passEmail").value.trim()};
    if(!/^[6-9]\d{9}$/.test(currentPassenger.phone)){showToast("Enter a valid 10-digit Indian mobile number.");return;}
    openReviewModal();
  });
}

function openReviewModal(){
  const total=selectedSeats.length*selectedBus.price+20;
  openModal("STEP 3 OF 3",`
    <h2>Review your journey</h2><p class="modal-sub">Check your details before confirming this demo booking.</p>
    <div class="ticket-card">
      <div class="ticket-id"><span>ROUTEGO · BOOKING REVIEW</span><span>DEMO</span></div>
      <div class="ticket-route"><div><strong>${escapeHTML(selectedBus.route.split(" → ")[0])}</strong><small>${selectedBus.depart} · Departure</small></div><i class="fa-solid fa-arrow-right" style="color:#aaa"></i><div style="text-align:right"><strong>${escapeHTML(selectedBus.route.split(" → ")[1])}</strong><small>${selectedBus.arrive} · Arrival</small></div></div>
      <div class="ticket-detail-grid">
        <div><span>TRAVEL DATE</span><b>${formatDate(selectedBus.date)}</b></div><div><span>BUS</span><b>${escapeHTML(selectedBus.name)}</b></div>
        <div><span>PASSENGER</span><b>${escapeHTML(currentPassenger.name)}</b></div><div><span>SEAT(S)</span><b>${selectedSeats.join(", ")}</b></div>
        <div><span>PHONE</span><b>${escapeHTML(currentPassenger.phone)}</b></div><div><span>TOTAL FARE</span><b>₹${total}</b></div>
      </div>
    </div>
    <div class="demo-alert"><i class="fa-solid fa-triangle-exclamation"></i> Confirming creates a local demo record only. Do not enter real payment information.</div>
    <div class="modal-actions"><button class="secondary-btn" id="reviewBack">Back</button><button class="primary-btn" id="confirmBooking">Confirm demo booking <i class="fa-solid fa-check"></i></button></div>`);
  $("#reviewBack").addEventListener("click",openPassengerModal);
  $("#confirmBooking").addEventListener("click",confirmBooking);
}

function confirmBooking(){
  const booking={
    id:"RG"+Date.now().toString().slice(-8),
    busId:selectedBus.id,busName:selectedBus.name,route:selectedBus.route,
    date:selectedBus.date,depart:selectedBus.depart,arrive:selectedBus.arrive,
    seats:[...selectedSeats],passenger:currentPassenger,
    total:selectedSeats.length*selectedBus.price+20,cancelled:false,
    createdAt:new Date().toISOString()
  };
  const bookings=getBookings();
  const conflict=bookings.some(b=>!b.cancelled&&b.busId===booking.busId&&b.date===booking.date&&b.seats.some(seat=>booking.seats.includes(seat)));
  if(conflict){showToast("A selected seat was just booked. Please choose again.");closeModal();return;}
  bookings.unshift(booking);saveBookings(bookings);currentBooking=booking;
  renderBookings();openSuccessModal(booking);
}
function openSuccessModal(booking){
  openModal("BOOKING CONFIRMED",`
    <div class="ticket-success">
      <div class="success-icon"><i class="fa-solid fa-check"></i></div>
      <h2>Your demo ticket is ready!</h2>
      <p class="modal-sub">Your booking has been saved in this browser. This is not a valid travel ticket.</p>
    </div>
    <div class="ticket-card" id="printTicket">
      <div class="ticket-id"><span>ROUTEGO · E-TICKET</span><span>${escapeHTML(booking.id)}</span></div>
      <div class="ticket-route"><div><strong>${escapeHTML(booking.route.split(" → ")[0])}</strong><small>${booking.depart} · Departure</small></div><i class="fa-solid fa-bus" style="color:#aaa"></i><div style="text-align:right"><strong>${escapeHTML(booking.route.split(" → ")[1])}</strong><small>${booking.arrive} · Arrival</small></div></div>
      <div class="ticket-detail-grid">
        <div><span>PASSENGER</span><b>${escapeHTML(booking.passenger.name)}</b></div><div><span>DATE</span><b>${formatDate(booking.date)}</b></div>
        <div><span>SEAT(S)</span><b>${booking.seats.join(", ")}</b></div><div><span>BUS</span><b>${escapeHTML(booking.busName)}</b></div>
        <div><span>MOBILE</span><b>${escapeHTML(booking.passenger.phone)}</b></div><div><span>DEMO TOTAL</span><b>₹${booking.total}</b></div>
      </div>
    </div>
    <div class="demo-alert">Demo ticket only — not accepted by any bus operator. No payment was processed.</div>
    <div class="modal-actions"><button class="secondary-btn" id="printBtn"><i class="fa-solid fa-print"></i> Print</button><button class="primary-btn" id="doneBtn">Done</button></div>`);
  $("#printBtn").addEventListener("click",()=>window.print());
  $("#doneBtn").addEventListener("click",()=>{closeModal();$("#bookings").scrollIntoView({behavior:"smooth"});});
}

function renderBookings(){
  const bookings=getBookings();
  $("#bookingTotal").textContent=`${bookings.length} ticket${bookings.length===1?"":"s"}`;
  if(!bookings.length){
    $("#bookingList").innerHTML=`<div class="empty-state"><i class="fa-solid fa-ticket"></i><h3>No bookings yet</h3><p>Your confirmed demo tickets will appear here.</p></div>`;return;
  }
  $("#bookingList").innerHTML=bookings.map(booking=>`
    <article class="saved-booking">
      <div><h3>${escapeHTML(booking.route)} ${booking.cancelled?'<span style="color:#c75a5a;font-size:10px">· CANCELLED</span>':''}</h3>
      <p>${formatDate(booking.date)} · ${escapeHTML(booking.busName)} · Seat(s): ${booking.seats.join(", ")} · ID: ${escapeHTML(booking.id)}</p></div>
      <div class="saved-actions"><strong>₹${booking.total}</strong>${booking.cancelled?"":`<button class="cancel-btn" data-cancel="${booking.id}">Cancel demo</button>`}</div>
    </article>`).join("");
  document.querySelectorAll("[data-cancel]").forEach(button=>button.addEventListener("click",()=>{
    if(!confirm("Cancel this local demo booking?"))return;
    const updated=getBookings().map(b=>b.id===button.dataset.cancel?{...b,cancelled:true}:b);
    saveBookings(updated);renderBookings();showToast("Demo booking cancelled.");
  }));
}
$("#menuToggle").addEventListener("click",()=>$(".nav-links").classList.toggle("open"));
document.querySelectorAll(".nav-links a").forEach(link=>link.addEventListener("click",()=>$(".nav-links").classList.remove("open")));
renderBookings();
