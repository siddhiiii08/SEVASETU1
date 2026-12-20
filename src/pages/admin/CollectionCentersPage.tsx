import React, { useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { Plus, Edit3, MapPin, Phone, Clock, User } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { Modal } from "../../components/Modal";
import { LeafletMapPicker } from "../../components/LeafletMapPicker";
import { usePortal } from "../../context/PortalContext";
import { CollectionCenter } from "../../types/models";

export const CollectionCentersPage: React.FC = () => {
  const { collectionCenters, inventory, addCollectionCenter, editCollectionCenter } = usePortal();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCenter, setEditingCenter] = useState<CollectionCenter | null>(null);

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState(15.8497);
  const [longitude, setLongitude] = useState(74.4977);
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [openingHours, setOpeningHours] = useState("09:00 AM – 06:30 PM (Daily)");

  const openCreate = () => {
    setEditingCenter(null);
    setName("");
    setAddress("");
    setLatitude(15.8497);
    setLongitude(74.4977);
    setContactPerson("");
    setPhone("");
    setOpeningHours("09:00 AM – 06:30 PM (Daily)");
    setModalOpen(true);
  };

  const openEdit = (c: CollectionCenter) => {
    setEditingCenter(c);
    setName(c.name);
    setAddress(c.address);
    setLatitude(c.latitude);
    setLongitude(c.longitude);
    setContactPerson(c.contactPerson);
    setPhone(c.phone);
    setOpeningHours(c.openingHours);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !address.trim()) return;
    if (editingCenter) {
      await editCollectionCenter(editingCenter._id, {
        name: name.trim(),
        address: address.trim(),
        latitude,
        longitude,
        contactPerson: contactPerson.trim(),
        phone: phone.trim(),
        openingHours: openingHours.trim(),
      });
    } else {
      await addCollectionCenter({
        name: name.trim(),
        address: address.trim(),
        latitude,
        longitude,
        contactPerson: contactPerson.trim(),
        phone: phone.trim(),
        openingHours: openingHours.trim(),
      });
    }
    setModalOpen(false);
  };

  return (
    <DashboardLayout
      title="Collection Centers & Warehouses"
      subtitle="Manage depot locations, opening hours, contact staff, and stored inventory at each center."
      action={
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Center</span>
        </button>
      }
    >
      {/* Overview Map */}
      <div className="bg-white rounded-2xl border border-[#E5DEC9] p-4">
        <div className="rounded-xl overflow-hidden border border-[#D8D0BC] h-64">
          <MapContainer center={[15.96, 74.54]} zoom={9} scrollWheelZoom={false} className="w-full h-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {collectionCenters.map((c) => (
              <Marker key={c._id} position={[c.latitude, c.longitude]}>
                <Popup>
                  <div className="text-xs space-y-1">
                    <p className="font-bold">{c.name}</p>
                    <p>{c.address}</p>
                    <p>{c.openingHours}</p>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>

      {/* Center Cards with Stored Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {collectionCenters.map((center) => {
          const itemsHere = inventory.filter((i) => i.collectionCenterId === center._id);
          const totalUnits = itemsHere.reduce((s, i) => s + i.availableQuantity, 0);

          return (
            <div
              key={center._id}
              className="bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono font-semibold text-[#2D5A4A]">{center._id}</p>
                  <h2 className="text-xl font-bold text-[#1F2A33] mt-0.5">{center.name}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => openEdit(center)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D8D0BC] text-xs font-semibold hover:bg-[#FBF7F0]"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </button>
              </div>

              <div className="space-y-1.5 text-sm text-[#52606D]">
                <p className="flex items-start gap-2 text-[#1F2A33]">
                  <MapPin className="w-4 h-4 text-[#2D5A4A] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{center.address}</span>
                </p>
                <p className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#2D5A4A]" aria-hidden="true" />
                  <span>Contact: {center.contactPerson}</span>
                </p>
                <p className="flex items-center gap-2 font-mono text-xs">
                  <Phone className="w-4 h-4 text-[#2D5A4A]" aria-hidden="true" />
                  <span>{center.phone}</span>
                </p>
                <p className="flex items-center gap-2 text-xs">
                  <Clock className="w-4 h-4 text-[#D98324]" aria-hidden="true" />
                  <span>{center.openingHours}</span>
                </p>
              </div>

              <div className="pt-3 border-t border-[#EFE9D8]">
                <p className="text-xs font-semibold text-[#1F2A33] mb-2">
                  Stock Stored Here ({itemsHere.length} items · {totalUnits} total units)
                </p>
                {itemsHere.length === 0 ? (
                  <p className="text-xs text-[#52606D]">No stock currently assigned to this center.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {itemsHere.map((item) => (
                      <li
                        key={item._id}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#FBF7F0] border border-[#EFE9D8]"
                      >
                        <span className="font-medium text-[#1F2A33]">{item.itemName}</span>
                        <span className="font-mono font-bold tabular-nums text-[#2D5A4A]">
                          {item.availableQuantity} {item.unit}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCenter ? "Edit Collection Center" : "Add Collection Center"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="ctr-name" className="block text-xs font-semibold text-[#1F2A33]">
              Center Name *
            </label>
            <input
              id="ctr-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
            />
          </div>
          <div>
            <label htmlFor="ctr-addr" className="block text-xs font-semibold text-[#1F2A33]">
              Street Address *
            </label>
            <input
              id="ctr-addr"
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="ctr-person" className="block text-xs font-semibold text-[#1F2A33]">
                Contact Person *
              </label>
              <input
                id="ctr-person"
                type="text"
                required
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label htmlFor="ctr-phone" className="block text-xs font-semibold text-[#1F2A33]">
                Phone *
              </label>
              <input
                id="ctr-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
            <div>
              <label htmlFor="ctr-hours" className="block text-xs font-semibold text-[#1F2A33]">
                Opening Hours
              </label>
              <input
                id="ctr-hours"
                type="text"
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
              />
            </div>
          </div>

          <LeafletMapPicker
            latitude={latitude}
            longitude={longitude}
            address={address}
            onChange={(c) => {
              setLatitude(c.latitude);
              setLongitude(c.longitude);
            }}
          />

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-bold"
            >
              Save Center
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
