// Vehicle Make and Model Master Data
export const vehicleMaster = {
  Toyota: ['Camry', 'Corolla', 'Land Cruiser', 'Prado', 'Hilux', 'Yaris', 'RAV4', 'Fortuner', 'Innova'],
  Nissan: ['Patrol', 'Altima', 'Maxima', 'Sunny', 'X-Trail', 'Kicks', 'Pathfinder'],
  Honda: ['Accord', 'Civic', 'CR-V', 'City', 'HR-V', 'Pilot'],
  'Hyundai': ['Sonata', 'Elantra', 'Tucson', 'Santa Fe', 'Accent', 'Creta', 'Kona'],
  Kia: ['Optima', 'Sportage', 'Sorento', 'Rio', 'Seltos', 'Carnival'],
  Ford: ['Explorer', 'Expedition', 'F-150', 'Edge', 'Escape', 'Mustang'],
  Chevrolet: ['Tahoe', 'Suburban', 'Silverado', 'Traverse', 'Equinox'],
  GMC: ['Yukon', 'Sierra', 'Acadia', 'Terrain'],
  Mitsubishi: ['Pajero', 'Lancer', 'Outlander', 'ASX', 'Attrage'],
  Mazda: ['CX-5', 'CX-9', 'Mazda3', 'Mazda6', 'CX-3'],
  Lexus: ['LX', 'RX', 'ES', 'GX', 'NX', 'IS'],
  'Mercedes-Benz': ['C-Class', 'E-Class', 'S-Class', 'GLE', 'GLC', 'G-Class'],
  BMW: ['3 Series', '5 Series', '7 Series', 'X3', 'X5', 'X7'],
  Audi: ['A4', 'A6', 'Q5', 'Q7', 'Q8'],
  'Land Rover': ['Range Rover', 'Discovery', 'Defender', 'Evoque'],
  Jeep: ['Wrangler', 'Grand Cherokee', 'Cherokee', 'Compass'],
  Dodge: ['Durango', 'Charger', 'Challenger'],
  Volkswagen: ['Tiguan', 'Passat', 'Jetta', 'Golf'],
  Renault: ['Duster', 'Captur', 'Koleos'],
  Peugeot: ['3008', '5008', '2008', '508'],
  Suzuki: ['Swift', 'Vitara', 'Jimny', 'Ertiga'],
  Subaru: ['Outback', 'Forester', 'XV', 'Legacy']
};

export const getAllMakes = () => Object.keys(vehicleMaster).sort();

export const getModelsByMake = (make) => vehicleMaster[make] || [];
