import React, { useState } from "react";
import { FaSearch } from "react-icons/fa";

function SearchBar({ placeholder = "Search jobs, companies, skills..." }) {
  const [search, setSearch] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    if (search.trim()) {
      console.log("Searching for:", search);
    }
  };

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <div className="search-input-wrapper">
        <FaSearch />

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={placeholder}
        />
      </div>

      <button type="submit">
        Search
      </button>
    </form>
  );
}

export default SearchBar;