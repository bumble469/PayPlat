import { useState } from "react";

const DepositDialog = ({ open, onClose, onConfirm }) => {
  const [amount, setAmount] = useState("");

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center
      transition-opacity duration-200
      ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`}
    >
      <div
        className={`absolute inset-0 bg-black/30 transition-opacity duration-200
        ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />

      <div
        className={`relative w-full max-w-sm bg-white rounded-xl shadow-lg p-6 mx-4
        transform transition-all duration-200
        ${open ? "scale-100 translate-y-0 opacity-100" : "scale-95 translate-y-2 opacity-0"}`}
      >
        <h2 className="text-lg font-semibold text-blue-700 mb-2">
          Deposit Money
        </h2>

        <p className="text-sm text-blue-500 mb-4">
          Enter the amount you want to deposit
        </p>

        <input
          type="number"
          min="1"
          placeholder="Amount"
          value={amount}
          inputMode="numeric"
          onChange={(e) => {
            const val = e.target.value;
            if(val == "" || Number(val) >= 0){
                setAmount(val)
            }
          }}
          className="w-full px-4 py-2.5 mb-6 border border-blue-200 rounded-lg text-sm
          focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm border border-blue-300 text-blue-600
            rounded-lg hover:bg-blue-50 transition cursor-pointer"
          >
            Cancel
          </button>

          <button
            onClick={() => onConfirm(Number(amount))}
            disabled={!amount || Number(amount) <= 0}
            className="px-4 py-2 text-sm bg-blue-600 text-white
            rounded-lg hover:bg-blue-700 transition
            disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Deposit
          </button>
        </div>
      </div>
    </div>
  );
};

export default DepositDialog;
