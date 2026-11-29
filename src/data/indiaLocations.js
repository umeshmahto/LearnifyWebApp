/**
 * Frontend-owned Indian address suggestions.
 * City options are common cities/towns, not an exhaustive municipal directory.
 * The registration field remains editable so students from smaller towns can
 * enter their exact city without needing a master-data API.
 */
export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const INDIAN_UNION_TERRITORIES = [
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
];

export const INDIAN_STATES_AND_UTS = [
  ...INDIAN_STATES,
  ...INDIAN_UNION_TERRITORIES,
];

export const INDIAN_CITIES_BY_STATE = {
  'Andhra Pradesh': [
    'Amaravati', 'Visakhapatnam', 'Vijayawada', 'Guntur', 'Tirupati',
    'Kurnool', 'Nellore', 'Rajamahendravaram', 'Kakinada', 'Anantapur',
    'Kadapa', 'Eluru', 'Ongole', 'Srikakulam', 'Vizianagaram',
    'Machilipatnam', 'Chittoor', 'Tenali',
  ],
  'Arunachal Pradesh': [
    'Itanagar', 'Naharlagun', 'Tawang', 'Pasighat', 'Ziro', 'Bomdila',
    'Tezu', 'Aalo', 'Namsai', 'Roing',
  ],
  Assam: [
    'Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat', 'Tezpur', 'Nagaon',
    'Tinsukia', 'Bongaigaon', 'Diphu', 'Sivasagar', 'North Lakhimpur',
    'Goalpara', 'Dhubri',
  ],
  Bihar: [
    'Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Darbhanga', 'Purnia',
    'Bihar Sharif', 'Ara', 'Begusarai', 'Katihar', 'Munger', 'Chhapra',
    'Samastipur', 'Hajipur', 'Bettiah', 'Motihari', 'Sasaram', 'Siwan',
  ],
  Chhattisgarh: [
    'Raipur', 'Bhilai', 'Bilaspur', 'Korba', 'Durg', 'Rajnandgaon',
    'Jagdalpur', 'Ambikapur', 'Raigarh', 'Dhamtari', 'Mahasamund', 'Kanker',
  ],
  Goa: [
    'Panaji', 'Margao', 'Vasco da Gama', 'Mapusa', 'Ponda', 'Bicholim',
    'Curchorem', 'Canacona', 'Quepem', 'Sanquelim',
  ],
  Gujarat: [
    'Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar', 'Jamnagar',
    'Junagadh', 'Gandhinagar', 'Anand', 'Nadiad', 'Morbi', 'Mehsana',
    'Bharuch', 'Vapi', 'Navsari', 'Porbandar', 'Palanpur', 'Godhra',
  ],
  Haryana: [
    'Gurugram', 'Faridabad', 'Panipat', 'Ambala', 'Hisar', 'Rohtak',
    'Karnal', 'Sonipat', 'Yamunanagar', 'Panchkula', 'Kurukshetra',
    'Rewari', 'Sirsa', 'Bhiwani', 'Kaithal', 'Jind', 'Fatehabad',
  ],
  'Himachal Pradesh': [
    'Shimla', 'Dharamshala', 'Solan', 'Mandi', 'Kullu', 'Manali', 'Una',
    'Hamirpur', 'Bilaspur', 'Chamba', 'Nahan', 'Palampur', 'Baddi',
  ],
  Jharkhand: [
    'Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro', 'Deoghar', 'Hazaribagh',
    'Giridih', 'Ramgarh', 'Medininagar', 'Chas', 'Dumka', 'Sahibganj',
    'Chaibasa', 'Phusro', 'Gumla', 'Lohardaga', 'Koderma', 'Jamtara',
  ],
  Karnataka: [
    'Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi', 'Dharwad', 'Belagavi',
    'Kalaburagi', 'Davanagere', 'Ballari', 'Shivamogga', 'Tumakuru',
    'Udupi', 'Hassan', 'Vijayapura', 'Bidar', 'Raichur', 'Chitradurga',
  ],
  Kerala: [
    'Thiruvananthapuram', 'Kochi', 'Kozhikode', 'Thrissur', 'Kollam',
    'Alappuzha', 'Palakkad', 'Kannur', 'Kottayam', 'Malappuram',
    'Kasaragod', 'Pathanamthitta', 'Idukki', 'Wayanad',
  ],
  'Madhya Pradesh': [
    'Bhopal', 'Indore', 'Jabalpur', 'Gwalior', 'Ujjain', 'Sagar', 'Rewa',
    'Satna', 'Ratlam', 'Dewas', 'Chhindwara', 'Burhanpur', 'Khandwa',
    'Morena', 'Shivpuri', 'Vidisha', 'Neemuch',
  ],
  Maharashtra: [
    'Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane', 'Navi Mumbai',
    'Chhatrapati Sambhajinagar', 'Kolhapur', 'Solapur', 'Amravati',
    'Jalgaon', 'Latur', 'Nanded', 'Sangli', 'Akola', 'Ahmednagar',
    'Satara', 'Ratnagiri', 'Dhule', 'Chandrapur',
  ],
  Manipur: [
    'Imphal', 'Thoubal', 'Bishnupur', 'Churachandpur', 'Ukhrul',
    'Senapati', 'Kakching', 'Jiribam',
  ],
  Meghalaya: [
    'Shillong', 'Tura', 'Jowai', 'Nongpoh', 'Williamnagar', 'Baghmara',
    'Nongstoin', 'Mawkyrwat',
  ],
  Mizoram: [
    'Aizawl', 'Lunglei', 'Champhai', 'Kolasib', 'Serchhip', 'Mamit',
    'Lawngtlai', 'Saitual',
  ],
  Nagaland: [
    'Kohima', 'Dimapur', 'Mokokchung', 'Tuensang', 'Wokha', 'Zunheboto',
    'Mon', 'Phek', 'Longleng', 'Peren',
  ],
  Odisha: [
    'Bhubaneswar', 'Cuttack', 'Rourkela', 'Sambalpur', 'Berhampur', 'Puri',
    'Balasore', 'Bhadrak', 'Baripada', 'Jharsuguda', 'Koraput', 'Angul',
    'Dhenkanal', 'Jeypore', 'Kendrapara',
  ],
  Punjab: [
    'Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Mohali',
    'Hoshiarpur', 'Pathankot', 'Moga', 'Firozpur', 'Kapurthala', 'Sangrur',
    'Barnala', 'Gurdaspur', 'Faridkot', 'Muktsar',
  ],
  Rajasthan: [
    'Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Bikaner', 'Alwar',
    'Bharatpur', 'Sikar', 'Bhilwara', 'Pali', 'Sri Ganganagar',
    'Chittorgarh', 'Jaisalmer', 'Barmer', 'Tonk', 'Kishangarh',
  ],
  Sikkim: [
    'Gangtok', 'Namchi', 'Gyalshing', 'Mangan', 'Soreng', 'Pakyong',
    'Rangpo',
  ],
  'Tamil Nadu': [
    'Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem',
    'Tirunelveli', 'Erode', 'Vellore', 'Tiruppur', 'Thanjavur', 'Dindigul',
    'Hosur', 'Nagercoil', 'Kanchipuram', 'Thoothukudi', 'Karur',
    'Cuddalore', 'Kumbakonam', 'Tiruvannamalai',
  ],
  Telangana: [
    'Hyderabad', 'Warangal', 'Karimnagar', 'Nizamabad', 'Khammam',
    'Mahbubnagar', 'Nalgonda', 'Adilabad', 'Siddipet', 'Suryapet',
    'Ramagundam', 'Mancherial', 'Jagtial', 'Sangareddy',
  ],
  Tripura: [
    'Agartala', 'Udaipur', 'Dharmanagar', 'Kailasahar', 'Belonia',
    'Ambassa', 'Khowai', 'Bishalgarh', 'Sonamura', 'Sabroom',
  ],
  'Uttar Pradesh': [
    'Lucknow', 'Kanpur', 'Ghaziabad', 'Agra', 'Varanasi', 'Prayagraj',
    'Meerut', 'Noida', 'Gorakhpur', 'Bareilly', 'Aligarh', 'Moradabad',
    'Saharanpur', 'Jhansi', 'Mathura', 'Ayodhya', 'Firozabad',
    'Muzaffarnagar', 'Etawah', 'Sultanpur', 'Gonda', 'Mirzapur',
    'Rampur', 'Shahjahanpur', 'Jaunpur', 'Azamgarh',
  ],
  Uttarakhand: [
    'Dehradun', 'Haridwar', 'Roorkee', 'Haldwani', 'Rishikesh', 'Rudrapur',
    'Kashipur', 'Pithoragarh', 'Almora', 'Nainital', 'Srinagar', 'Ramnagar',
    'Kotdwar', 'Vikasnagar',
  ],
  'West Bengal': [
    'Kolkata', 'Howrah', 'Durgapur', 'Asansol', 'Siliguri', 'Bardhaman',
    'Kharagpur', 'Haldia', 'Malda', 'Darjeeling', 'Jalpaiguri',
    'Barrackpore', 'Krishnanagar', 'Berhampore', 'Purulia', 'Bankura',
    'Midnapore', 'Cooch Behar',
  ],
  'Andaman and Nicobar Islands': [
    'Sri Vijaya Puram (Port Blair)', 'Diglipur', 'Car Nicobar', 'Mayabunder',
    'Rangat', 'Hut Bay',
  ],
  Chandigarh: ['Chandigarh'],
  'Dadra and Nagar Haveli and Daman and Diu': [
    'Daman', 'Silvassa', 'Diu', 'Amli', 'Vapi',
  ],
  Delhi: ['Delhi', 'New Delhi'],
  'Jammu and Kashmir': [
    'Srinagar', 'Jammu', 'Anantnag', 'Baramulla', 'Udhampur', 'Kathua',
    'Sopore', 'Kupwara', 'Pulwama', 'Rajouri', 'Doda',
  ],
  Ladakh: ['Leh', 'Kargil', 'Diskit', 'Nubra'],
  Lakshadweep: ['Kavaratti', 'Agatti', 'Andrott', 'Minicoy', 'Kalpeni'],
  Puducherry: ['Puducherry', 'Karaikal', 'Mahe', 'Yanam'],
};
