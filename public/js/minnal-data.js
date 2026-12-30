// KSRTC's Minnal super deluxe services inside Kerala: the stands they call at, in order, and the published times of leaving and arriving.
// Compiled from public timetables (tickettogetlost.com, July 2021 page, and KSRTC notices repeated by travel channels). Times at the stands
// between are worked out from the road distance, except the Bathery service, whose times are published stand by stand.
export const STANDS = {
  TVM: ['Thiruvananthapuram', 'തിരുവനന്തപുരം', 8.4886, 76.9522, 'Thampanoor'], KTR: ['Kottarakkara', 'കൊട്ടാരക്കര', 8.9973, 76.7765], KTM: ['Kottayam', 'കോട്ടയം', 9.5880, 76.5220], MVP: ['Muvattupuzha', 'മൂവാറ്റുപുഴ', 9.9860, 76.5790], TCR: ['Thrissur', 'തൃശ്ശൂർ', 10.5150, 76.2075],
  KZD: ['Kozhikode', 'കോഴിക്കോട്', 11.25985, 75.78535], THM: ['Thamarassery', 'താമരശ്ശേരി', 11.4137, 75.9380], KLP: ['Kalpetta', 'കൽപ്പറ്റ', 11.6088, 76.0830], SBY: ['Sulthan Bathery', 'സുൽത്താൻ ബത്തേരി', 11.6625, 76.2570], KLM: ['Kollam', 'കൊല്ലം', 8.8880, 76.5838], ALP: ['Alappuzha', 'ആലപ്പുഴ', 9.4994, 76.3460],
  EKM: ['Vyttila Hub, Kochi', 'വൈറ്റില ഹബ്', 9.9685, 76.3213], KTK: ['Kottakkal', 'കോട്ടക്കൽ', 10.9990, 75.9995], KNR: ['Kannur', 'കണ്ണൂർ', 11.8700, 75.3690], PMN: ['Perinthalmanna', 'പെരിന്തൽമണ്ണ', 10.9760, 76.2260], MND: ['Mananthavady', 'മാനന്തവാടി', 11.8020, 76.0020], KMG: ['Kothamangalam', 'കോതമംഗലം', 10.0610, 76.6270],
  ADM: ['Adimaly', 'അടിമാലി', 10.0140, 76.9560], MNR: ['Munnar', 'മൂന്നാർ', 10.0790, 77.0600], TDP: ['Thodupuzha', 'തൊടുപുഴ', 9.8940, 76.7170], CHT: ['Cheruthoni', 'ചെറുതോണി', 9.8480, 76.9690], KTP: ['Kattappana', 'കട്ടപ്പന', 9.7510, 77.1160], PYN: ['Payyanur', 'പയ്യന്നൂർ', 12.1040, 75.2050], KHD: ['Kanhangad', 'കാഞ്ഞങ്ങാട്', 12.3110, 75.0900],
  KSD: ['Kasaragod', 'കാസർഗോഡ്', 12.4960, 74.9890], PLA: ['Pala', 'പാലാ', 9.7080, 76.6850], PKD: ['Palakkad', 'പാലക്കാട്', 10.7710, 76.6500], MKD: ['Mannarkkad', 'മണ്ണാർക്കാട്', 10.9900, 76.4640], MLP: ['Malappuram', 'മലപ്പുറം', 11.0410, 76.0810]
};
const t = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const R = (stops, dep, arr, fare, times, on) => ({ stops: stops.split(' '), dep: t(dep), min: ((t(arr) - t(dep)) % 1440 + 1440) % 1440, fare, times: times?.split(' ').map(t), on });
export const TRIPS = [
  R('TVM KLM ALP EKM TCR KTK KZD KNR', '20:45', '06:15', 671), R('KNR KZD KTK TCR EKM ALP KLM TVM', '19:30', '05:00', 671), R('TVM KLM ALP EKM TCR KTK KZD', '23:45', '07:25', 561), R('KZD KTK TCR EKM ALP KLM TVM', '20:55', '05:00', 561),
  R('TVM KTR KTM MVP TCR PMN THM KLP MND', '20:30', '05:40', 651), R('MND KLP THM PMN TCR EKM ALP KLM TVM', '19:00', '04:30', 661), R('TVM KTR KTM MVP TCR KZD THM KLP SBY', '20:00', '05:20', 661, '20:00 21:15 22:35 23:50 01:05 03:20 04:05 04:55 05:20'), R('SBY KLP THM KZD TCR MVP KTM KTR TVM', '22:02', '07:20', 661, '22:02 22:25 23:15 23:45 02:10 03:30 04:30 06:05 07:20'),
  R('TVM KTR KTM MVP TCR PMN THM KLP SBY', '23:00', '08:00', 631), R('SBY KLP THM PMN TCR MVP KTM KTR TVM', '20:30', '05:30', 631), R('TVM KLM ALP EKM KMG ADM MNR', '23:15', '05:45', 481), R('MNR ADM KMG EKM ALP KLM TVM', '20:00', '02:30', 481), R('TVM KTR KTM TDP CHT KTP', '23:55', '06:00', 431), R('KTP CHT TDP KTM KTR TVM', '22:30', '04:45', 431),
  R('KTM MVP TCR KTK KZD KNR PYN KHD KSD', '21:30', '06:00', 591), R('KSD KHD PYN KNR KZD KTK TCR MVP KTM', '21:00', '05:20', 591), R('PLA TDP MVP TCR KTK KZD KNR PYN KHD KSD', '20:30', '05:00', 591), R('KSD KHD PYN KNR KZD KTK TCR MVP TDP PLA', '19:45', '04:20', 591), R('PKD TCR MVP KTM KTR TVM', '21:30', '04:00', 471), R('TVM KTR KTM MVP TCR PKD', '21:30', '04:00', 471),
  R('PKD TCR EKM ALP KLM TVM', '19:30', '04:30', 471, null, 'Kanyakumari'), R('TVM KLM ALP EKM TCR PKD', '19:45', '05:15', 471, null), R('PKD MKD PMN MLP KZD KNR', '20:00', '01:15', 431, null, 'Kollur')
];
